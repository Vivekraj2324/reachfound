from typing import List, Optional
from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy import func
from sqlalchemy.orm import Session, selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Founder, Startup, StartupSource, User
from app.schemas.startup import (
    CSVImportResponse,
    ResearchImportRequest,
    ResearchImportResponse,
    ResearchPreviewResponse,
    StartupCreate,
    StartupResponse,
    StartupUpdate,
)
from app.services.csv_importer import import_founders_csv, import_startups_csv
from app.services.startup_researcher import (
    get_workspace_research_csv_paths,
    import_reviewed_research,
    preview_research_csvs,
)

router = APIRouter(prefix="/startups", tags=["Startup Database"])


def _serialize_startup(startup: Startup, founder_count: int) -> StartupResponse:
    return StartupResponse(
        id=startup.id,
        startup_code=startup.startup_code,
        name=startup.name,
        website=startup.website,
        industry=startup.industry,
        headquarters=startup.headquarters,
        founded_year=startup.founded_year,
        description=startup.description,
        technologies=startup.technologies or [],
        stage=startup.stage,
        careers_url=startup.careers_url,
        hiring_info_verified=startup.hiring_info_verified,
        source_url=startup.source_url,
        verification_status=startup.verification_status,
        verification_date=startup.verification_date,
        created_at=startup.created_at,
        updated_at=startup.updated_at,
        founder_count=founder_count,
        sources=startup.sources,
    )


@router.get("", response_model=List[StartupResponse])
def list_startups(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    query = db.query(Startup).options(selectinload(Startup.sources))
    if industry and industry != "All":
        query = query.filter(Startup.industry == industry)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Startup.name.ilike(pattern)
            | Startup.description.ilike(pattern)
            | Startup.headquarters.ilike(pattern)
        )
    startups = query.order_by(Startup.name.asc()).all()

    counts = dict(
        db.query(Founder.startup_id, func.count(Founder.id))
        .group_by(Founder.startup_id)
        .all()
    )
    return [_serialize_startup(s, counts.get(s.id, 0)) for s in startups]


@router.post("", response_model=StartupResponse, status_code=status.HTTP_201_CREATED)
def create_startup(
    payload: StartupCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    existing = db.query(Startup).filter(Startup.startup_code == payload.startup_code).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Startup code '{payload.startup_code}' already exists",
        )

    startup = Startup(**payload.model_dump())
    db.add(startup)
    db.flush()
    db.add(
        StartupSource(
            startup_id=startup.id,
            source_name="Manual Admin Entry",
            source_url=payload.source_url,
            verified_at=payload.verification_date,
        )
    )
    db.commit()
    db.refresh(startup)
    return _serialize_startup(startup, 0)


@router.put("/{startup_id}", response_model=StartupResponse)
def update_startup(
    startup_id: int,
    payload: StartupUpdate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    startup = (
        db.query(Startup)
        .options(selectinload(Startup.sources))
        .filter(Startup.id == startup_id)
        .first()
    )
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(startup, key, value)

    db.commit()
    db.refresh(startup)
    founder_count = db.query(Founder).filter(Founder.startup_id == startup.id).count()
    return _serialize_startup(startup, founder_count)


@router.delete("/{startup_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_startup(
    startup_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    startup = db.query(Startup).filter(Startup.id == startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")
    db.delete(startup)
    db.commit()


@router.post("/import", response_model=CSVImportResponse)
async def import_csv(
    file: UploadFile = File(...),
    kind: str = Query(default="auto", pattern="^(auto|startups|founders)$"),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if not (file.filename or "").lower().endswith(".csv"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please upload a valid .csv file",
        )

    raw = await file.read()
    try:
        csv_text = raw.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="CSV file must be UTF-8 encoded",
        ) from exc

    non_empty_lines = [ln for ln in csv_text.lstrip("\ufeff").splitlines() if ln.strip()]
    header_line = non_empty_lines[0] if non_empty_lines else ""
    if kind == "founders" or (kind == "auto" and "founder_code" in header_line):
        return import_founders_csv(db, "\n".join(non_empty_lines))
    return import_startups_csv(db, "\n".join(non_empty_lines))


@router.post("/research/preview", response_model=ResearchPreviewResponse)
async def preview_research_import(
    startups_file: Optional[UploadFile] = File(default=None),
    founders_file: Optional[UploadFile] = File(default=None),
    use_workspace_csvs: bool = Query(default=True),
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if startups_file and founders_file:
        s_text = (await startups_file.read()).decode("utf-8")
        f_text = (await founders_file.read()).decode("utf-8")
    elif use_workspace_csvs:
        s_path, f_path = get_workspace_research_csv_paths()
        if not s_path or not f_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace research CSV files (indian_startups.csv / indian_founders.csv) not found.",
            )
        s_text = s_path.read_text(encoding="utf-8")
        f_text = f_path.read_text(encoding="utf-8")
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Provide both startups_file and founders_file or set use_workspace_csvs=true.",
        )
    return preview_research_csvs(db, s_text, f_text)


@router.post("/research/import", response_model=ResearchImportResponse)
def commit_research_import(
    payload: ResearchImportRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    if payload.startups is not None and payload.founders is not None:
        s_rows = payload.startups
        f_rows = payload.founders
    elif payload.use_workspace_csvs:
        s_path, f_path = get_workspace_research_csv_paths()
        if not s_path or not f_path:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Workspace research CSV files not found.",
            )
        preview = preview_research_csvs(
            db,
            s_path.read_text(encoding="utf-8"),
            f_path.read_text(encoding="utf-8"),
        )
        if preview.validation_errors:
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="; ".join(preview.validation_errors),
            )
        s_rows = preview.startups
        f_rows = preview.founders
    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No reviewed rows or workspace CSVs provided.",
        )

    return import_reviewed_research(
        db=db,
        startup_rows=s_rows,
        founder_rows=f_rows,
        include_pending=payload.include_pending,
    )

