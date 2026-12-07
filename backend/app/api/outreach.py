from datetime import date
from typing import List, Optional

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.outreach import (
    DashboardStatsResponse,
    OutreachCreateRequest,
    OutreachEventResponse,
    OutreachUpdateRequest,
    UserSettingsResponse,
    UserSettingsUpdate,
)
from app.services.dashboard_service import DashboardService
from app.services.outreach_service import OutreachService

router = APIRouter(tags=["Outreach & Dashboard"])


def get_outreach_service(db: Session = Depends(get_db)) -> OutreachService:
    return OutreachService(db)


def get_dashboard_service(db: Session = Depends(get_db)) -> DashboardService:
    return DashboardService(db)


@router.get("/outreach", response_model=List[OutreachEventResponse])
def list_outreach(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    return service.list_outreach(
        user_id=current_user.id,
        status_filter=status_filter,
        search=search,
        date_from=date_from,
        date_to=date_to,
    )


@router.post("/outreach", response_model=OutreachEventResponse, status_code=status.HTTP_201_CREATED)
def create_outreach(
    payload: OutreachCreateRequest,
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    return service.create_outreach(current_user.id, payload)


@router.put("/outreach/{outreach_id}", response_model=OutreachEventResponse)
def update_outreach(
    outreach_id: int,
    payload: OutreachUpdateRequest,
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    return service.update_outreach(current_user.id, outreach_id, payload)


@router.delete("/outreach/{outreach_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_outreach(
    outreach_id: int,
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    service.delete_outreach(current_user.id, outreach_id)


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    service: DashboardService = Depends(get_dashboard_service),
    current_user: User = Depends(get_current_user),
):
    return service.get_stats(current_user.id)


@router.get("/settings", response_model=UserSettingsResponse)
def get_user_settings(
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    return service.get_user_settings(current_user)


@router.put("/settings", response_model=UserSettingsResponse)
def update_user_settings(
    payload: UserSettingsUpdate,
    service: OutreachService = Depends(get_outreach_service),
    current_user: User = Depends(get_current_user),
):
    return service.update_user_settings(current_user, payload)
