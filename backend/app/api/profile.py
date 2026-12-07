from fastapi import APIRouter, Depends, File, UploadFile
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.profile import (
    CandidateProfileResponse,
    CandidateProfileUpdate,
    ResumeUploadResponse,
)
from app.services.profile_service import ProfileService

router = APIRouter(prefix="/profile", tags=["Candidate Profile & Resume"])


def get_profile_service(db: Session = Depends(get_db)) -> ProfileService:
    return ProfileService(db)


@router.get("", response_model=CandidateProfileResponse)
def get_profile(
    service: ProfileService = Depends(get_profile_service),
    current_user: User = Depends(get_current_user),
):
    return service.get_or_create_profile(current_user)


@router.put("", response_model=CandidateProfileResponse)
def update_profile(
    payload: CandidateProfileUpdate,
    service: ProfileService = Depends(get_profile_service),
    current_user: User = Depends(get_current_user),
):
    return service.update_profile(current_user, payload)


@router.post("/resume", response_model=ResumeUploadResponse)
async def upload_resume(
    file: UploadFile = File(...),
    service: ProfileService = Depends(get_profile_service),
    current_user: User = Depends(get_current_user),
):
    file_bytes = await file.read()
    return service.upload_resume(current_user, file.filename, file_bytes)
