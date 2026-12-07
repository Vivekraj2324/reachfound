from typing import List, Optional

from fastapi import APIRouter, Depends, File, Query, UploadFile, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.startup import (
    CSVImportResponse,
    ResearchImportRequest,
    ResearchImportResponse,
    ResearchPreviewResponse,
    StartupCreate,
    StartupResponse,
    StartupUpdate,
)
from app.services.startup_service import StartupService

router = APIRouter(prefix="/startups", tags=["Startups"])


def get_startup_service(db: Session = Depends(get_db)) -> StartupService:
    return StartupService(db)


@router.get("", response_model=List[StartupResponse])
def list_startups(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    stage: Optional[str] = Query(default=None),
    verification_status: Optional[str] = Query(default=None),
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    return service.list_startups(
        search=search,
        industry=industry,
        stage=stage,
        verification_status=verification_status,
    )


@router.post("", response_model=StartupResponse, status_code=status.HTTP_201_CREATED)
def create_startup(
    payload: StartupCreate,
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    return service.create_startup(payload)


@router.put("/{startup_id}", response_model=StartupResponse)
def update_startup(
    startup_id: int,
    payload: StartupUpdate,
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    return service.update_startup(startup_id, payload)


@router.delete("/{startup_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_startup(
    startup_id: int,
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    service.delete_startup(startup_id)


@router.post("/import", response_model=CSVImportResponse)
async def import_csv(
    kind: str = Query(default="auto", pattern="^(auto|startups|founders)$"),
    file: UploadFile = File(...),
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    raw = await file.read()
    return service.import_csv(kind, raw)


@router.post("/research/preview", response_model=ResearchPreviewResponse)
async def preview_research_import(
    startups_file: Optional[UploadFile] = File(default=None),
    founders_file: Optional[UploadFile] = File(default=None),
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    startups_bytes = await startups_file.read() if startups_file is not None else None
    founders_bytes = await founders_file.read() if founders_file is not None else None
    return service.preview_research(
        startups_bytes=startups_bytes,
        founders_bytes=founders_bytes,
    )


@router.post("/research/import", response_model=ResearchImportResponse)
def commit_research_import(
    payload: ResearchImportRequest,
    service: StartupService = Depends(get_startup_service),
    _: User = Depends(get_current_user),
):
    return service.import_research(payload)
