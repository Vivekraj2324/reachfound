from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import CandidateProfile, Resume, User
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

router = APIRouter(prefix="/profile", tags=["Candidate Profile"])

MAX_RESUME_BYTES = 5 * 1024 * 1024  # 5 MB


def _get_or_create_profile(db: Session, user: User) -> CandidateProfile:
    profile = db.query(CandidateProfile).filter(CandidateProfile.user_id == user.id).first()
    if not profile:
        profile = CandidateProfile(
            user_id=user.id,
            full_name=user.full_name,
            email=user.email,
            completeness_score=15,
            fields_needing_review=["skills", "education", "projects", "career_goals"],
        )
        db.add(profile)
        db.commit()
        db.refresh(profile)
    return profile


@router.get("", response_model=CandidateProfileResponse)
def get_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = _get_or_create_profile(db, current_user)
    return CandidateProfileResponse.model_validate(profile)


@router.put("", response_model=CandidateProfileResponse)
def update_profile(
    payload: CandidateProfileUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = _get_or_create_profile(db, current_user)
    data = payload.model_dump()

    profile.full_name = data["full_name"]
    profile.email = data["email"]
    profile.phone = data["phone"]
    profile.education = data["education"]
    profile.university = data["university"]
    profile.skills = data["skills"]
    profile.programming_languages = data["programming_languages"]
    profile.frameworks = data["frameworks"]
    profile.projects = data["projects"]
    profile.work_experience = data["work_experience"]
    profile.certifications = data["certifications"]
    profile.interests = data["interests"]
    profile.career_goals = data["career_goals"]
    profile.fields_needing_review = data["fields_needing_review"]
    profile.completeness_score = calculate_completeness_score(data)

    db.commit()
    db.refresh(profile)
    run_founder_matching(db, current_user.id, profile)
    return CandidateProfileResponse.model_validate(profile)


@router.post("/resume", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    filename = file.filename or "resume.pdf"
    if not filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only PDF resumes are supported",
        )

    pdf_bytes = await file.read()
    if not pdf_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded PDF file is empty",
        )
    if len(pdf_bytes) > MAX_RESUME_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Resume file exceeds 5 MB limit",
        )

    try:
        extracted_text = extract_pdf_text(pdf_bytes)
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Could not parse PDF file: {exc}",
        ) from exc

    if not extracted_text:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="No selectable text found in PDF. Please upload a text-based PDF resume.",
        )

    parsed, confidence, fields_needing_review = parse_resume_text(extracted_text)

    resume = Resume(
        user_id=current_user.id,
        filename=filename,
        file_size=len(pdf_bytes),
        extracted_text=extracted_text,
        parsed_data=parsed,
        extraction_confidence=confidence,
    )
    db.add(resume)

    profile = _get_or_create_profile(db, current_user)
    profile.full_name = parsed["full_name"] or profile.full_name
    profile.email = parsed["email"] or profile.email
    profile.phone = parsed["phone"]
    profile.education = parsed["education"]
    profile.university = parsed["university"]
    profile.skills = parsed["skills"]
    profile.programming_languages = parsed["programming_languages"]
    profile.frameworks = parsed["frameworks"]
    profile.projects = parsed["projects"]
    profile.work_experience = parsed["work_experience"]
    profile.certifications = parsed["certifications"]
    profile.interests = parsed["interests"]
    profile.career_goals = parsed["career_goals"]
    profile.fields_needing_review = fields_needing_review
    profile.completeness_score = calculate_completeness_score(parsed)

    db.commit()
    db.refresh(resume)
    db.refresh(profile)
    run_founder_matching(db, current_user.id, profile)

    return ResumeUploadResponse(
        resume_id=resume.id,
        filename=resume.filename,
        file_size=resume.file_size,
        extracted_text_preview=extracted_text[:600],
        parsed_profile=CandidateProfileResponse.model_validate(profile),
        extraction_confidence=confidence,
        fields_needing_review=fields_needing_review,
    )

