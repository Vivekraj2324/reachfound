from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.startup import FounderCreate, FounderResponse, FounderUpdate
from app.services.founder_service import FounderService

router = APIRouter(prefix="/founders", tags=["Founders"])


def get_founder_service(db: Session = Depends(get_db)) -> FounderService:
    return FounderService(db)


@router.get("", response_model=List[FounderResponse])
def list_founders(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    startup_id: Optional[int] = Query(default=None),
    saved_only: bool = Query(default=False),
    service: FounderService = Depends(get_founder_service),
    current_user: User = Depends(get_current_user),
):
    return service.list_founders(
        user_id=current_user.id,
        search=search,
        industry=industry,
        startup_id=startup_id,
        saved_only=saved_only,
    )


@router.get("/{founder_id}", response_model=FounderResponse)
def get_founder(
    founder_id: int,
    service: FounderService = Depends(get_founder_service),
    current_user: User = Depends(get_current_user),
):
    return service.get_founder(founder_id, current_user.id)


@router.post("", response_model=FounderResponse, status_code=status.HTTP_201_CREATED)
def create_founder(
    payload: FounderCreate,
    service: FounderService = Depends(get_founder_service),
    _: User = Depends(get_current_user),
):
    return service.create_founder(payload)


@router.put("/{founder_id}", response_model=FounderResponse)
def update_founder(
    founder_id: int,
    payload: FounderUpdate,
    service: FounderService = Depends(get_founder_service),
    current_user: User = Depends(get_current_user),
):
    return service.update_founder(founder_id, payload, current_user.id)


@router.delete("/{founder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_founder(
    founder_id: int,
    service: FounderService = Depends(get_founder_service),
    _: User = Depends(get_current_user),
):
    service.delete_founder(founder_id)


@router.post("/{founder_id}/save", status_code=status.HTTP_200_OK)
def save_founder(
    founder_id: int,
    service: FounderService = Depends(get_founder_service),
    current_user: User = Depends(get_current_user),
):
    return service.save_founder(founder_id, current_user.id)


@router.delete("/{founder_id}/save", status_code=status.HTTP_200_OK)
def unsave_founder(
    founder_id: int,
    service: FounderService = Depends(get_founder_service),
    current_user: User = Depends(get_current_user),
):
    return service.unsave_founder(founder_id, current_user.id)
