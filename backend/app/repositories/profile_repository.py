from typing import Any, Dict, Optional

from sqlalchemy.orm import Session

from app.models.models import CandidateProfile, Resume


class ProfileRepository:
    """Data-access operations for user candidate profiles and uploaded resumes."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_user_id(self, user_id: int) -> Optional[CandidateProfile]:
        return (
            self.db.query(CandidateProfile)
            .filter(CandidateProfile.user_id == user_id)
            .first()
        )

    def create_default(self, *, user_id: int, full_name: str, email: str) -> CandidateProfile:
        profile = CandidateProfile(
            user_id=user_id,
            full_name=full_name,
            email=email,
            skills=[],
            programming_languages=[],
            frameworks=[],
            projects=[],
            work_experience=[],
            certifications=[],
            interests=[],
            fields_needing_review=[],
        )
        self.db.add(profile)
        self.db.flush()
        return profile

    def update_fields(self, profile: CandidateProfile, updates: Dict[str, Any]) -> CandidateProfile:
        for key, value in updates.items():
            setattr(profile, key, value)
        self.db.flush()
        return profile

    def create_resume(
        self,
        *,
        user_id: int,
        filename: str,
        file_size: int,
        extracted_text: str,
        parsed_data: Dict[str, Any],
        extraction_confidence: Dict[str, Any],
    ) -> Resume:
        resume = Resume(
            user_id=user_id,
            filename=filename,
            file_size=file_size,
            extracted_text=extracted_text,
            parsed_data=parsed_data,
            extraction_confidence=extraction_confidence,
        )
        self.db.add(resume)
        self.db.flush()
        return resume

    def get_latest_resume(self, user_id: int) -> Optional[Resume]:
        return (
            self.db.query(Resume)
            .filter(Resume.user_id == user_id)
            .order_by(Resume.created_at.desc())
            .first()
        )
