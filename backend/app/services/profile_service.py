from typing import Optional

from sqlalchemy.orm import Session

from app.core.database import transaction_scope
from app.core.exceptions import PayloadTooLargeError, ValidationError
from app.models.models import CandidateProfile, User
from app.repositories import ProfileRepository
from app.schemas.profile import (
    CandidateProfileResponse,
    CandidateProfileUpdate,
    ResumeUploadResponse,
)
from app.services.matching_engine import run_founder_matching
from app.services.resume_parser import (
    calculate_completeness_score,
    extract_pdf_text,
    parse_resume_text,
)

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB


class ProfileService:
    """Candidate profile management and PDF resume ingestion."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.profiles = ProfileRepository(db)

    def get_or_create_profile(self, user: User) -> CandidateProfile:
        profile = self.profiles.get_by_user_id(user.id)
        if profile:
            return profile

        with transaction_scope(self.db):
            profile = self.profiles.create_default(
                user_id=user.id,
                full_name=user.full_name,
                email=user.email,
            )
        self.db.refresh(profile)
        return profile

    def update_profile(
        self, user: User, payload: CandidateProfileUpdate
    ) -> CandidateProfileResponse:
        profile = self.get_or_create_profile(user)
        update_data = payload.model_dump()

        completeness = calculate_completeness_score(update_data)
        fields_needing_review = list(update_data.get("fields_needing_review", []))

        if update_data.get("skills") and "skills" in fields_needing_review:
            fields_needing_review.remove("skills")
        if (update_data.get("education") or update_data.get("university")) and "education" in fields_needing_review:
            fields_needing_review.remove("education")
        if update_data.get("projects") and "projects" in fields_needing_review:
            fields_needing_review.remove("projects")
        if update_data.get("career_goals") and "career_goals" in fields_needing_review:
            fields_needing_review.remove("career_goals")

        update_data["fields_needing_review"] = fields_needing_review
        update_data["completeness_score"] = completeness

        with transaction_scope(self.db):
            self.profiles.update_fields(profile, update_data)

        self.db.refresh(profile)
        return CandidateProfileResponse.model_validate(profile)

    def upload_resume(
        self, user: User, filename: Optional[str], file_bytes: bytes
    ) -> ResumeUploadResponse:
        safe_filename = (filename or "resume.pdf").strip()
        if not safe_filename.lower().endswith(".pdf"):
            raise ValidationError("Only PDF resumes (.pdf) are supported")

        if not file_bytes:
            raise ValidationError("Uploaded file is empty")
        if len(file_bytes) > MAX_RESUME_BYTES:
            raise PayloadTooLargeError("Resume file exceeds 5 MB limit")
        if not file_bytes.lstrip().startswith(b"%PDF"):
            raise ValidationError("Uploaded file does not appear to be a valid PDF")

        try:
            extracted_text = extract_pdf_text(file_bytes)
        except Exception as exc:
            raise ValidationError(f"Could not read PDF file: {exc}") from exc

        if len(extracted_text.strip()) < 25:
            raise ValidationError(
                "Could not extract readable text from PDF. Please upload a text-based PDF resume."
            )

        parsed, confidence, fields_needing_review = parse_resume_text(extracted_text)
        if not parsed.get("full_name"):
            parsed["full_name"] = user.full_name
        if not parsed.get("email"):
            parsed["email"] = user.email

        completeness = calculate_completeness_score(parsed)
        profile = self.get_or_create_profile(user)

        with transaction_scope(self.db):
            resume = self.profiles.create_resume(
                user_id=user.id,
                filename=safe_filename[:255],
                file_size=len(file_bytes),
                extracted_text=extracted_text,
                parsed_data=parsed,
                extraction_confidence=confidence,
            )
            self.profiles.update_fields(
                profile,
                {
                    "full_name": parsed.get("full_name"),
                    "email": parsed.get("email"),
                    "phone": parsed.get("phone"),
                    "education": parsed.get("education"),
                    "university": parsed.get("university"),
                    "skills": parsed.get("skills", []),
                    "programming_languages": parsed.get("programming_languages", []),
                    "frameworks": parsed.get("frameworks", []),
                    "projects": parsed.get("projects", []),
                    "work_experience": parsed.get("work_experience", []),
                    "certifications": parsed.get("certifications", []),
                    "interests": parsed.get("interests", []),
                    "career_goals": parsed.get("career_goals"),
                    "fields_needing_review": fields_needing_review,
                    "completeness_score": completeness,
                },
            )

        self.db.refresh(profile)
        self.db.refresh(resume)

        # Refresh founder matches synchronously so Overview & Discover show updated results immediately.
        run_founder_matching(self.db, user.id, profile)

        preview = extracted_text[:600] + ("..." if len(extracted_text) > 600 else "")
        return ResumeUploadResponse(
            resume_id=resume.id,
            filename=resume.filename,
            file_size=resume.file_size,
            extracted_text_preview=preview,
            parsed_profile=CandidateProfileResponse.model_validate(profile),
            extraction_confidence=confidence,
            fields_needing_review=fields_needing_review,
        )

