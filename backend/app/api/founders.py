from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import Founder, FounderSource, SavedFounder, Startup, User
from app.schemas.startup import FounderCreate, FounderResponse, FounderUpdate

router = APIRouter(prefix="/founders", tags=["Founders"])


def _serialize_founder(founder: Founder, saved_ids: set[int]) -> FounderResponse:
    startup = founder.startup
    return FounderResponse(
        id=founder.id,
        founder_code=founder.founder_code,
        startup_id=founder.startup_id,
        name=founder.name,
        designation=founder.designation,
        linkedin_url=founder.linkedin_url,
        public_email=founder.public_email,
        email_verification_status=founder.email_verification_status,
        email_source=founder.email_source,
        verification_status=founder.verification_status,
        verification_date=founder.verification_date,
        background=founder.background,
        skills_interests=founder.skills_interests or [],
        startup_name=startup.name,
        startup_code=startup.startup_code,
        startup_website=startup.website,
        startup_industry=startup.industry,
        startup_headquarters=startup.headquarters,
        startup_description=startup.description,
        startup_technologies=startup.technologies or [],
        startup_stage=startup.stage,
        startup_careers_url=startup.careers_url,
        startup_hiring_info_verified=startup.hiring_info_verified,
        startup_source_url=startup.source_url,
        is_saved=founder.id in saved_ids,
        sources=founder.sources,
        created_at=founder.created_at,
        updated_at=founder.updated_at,
    )


@router.get("", response_model=List[FounderResponse])
def list_founders(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    startup_id: Optional[int] = Query(default=None),
    saved_only: bool = Query(default=False),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    saved_ids = {
        row.founder_id
        for row in db.query(SavedFounder.founder_id)
        .filter(SavedFounder.user_id == current_user.id)
        .all()
    }

    query = (
        db.query(Founder)
        .join(Startup)
        .options(joinedload(Founder.startup), selectinload(Founder.sources))
    )
    if startup_id:
        query = query.filter(Founder.startup_id == startup_id)
    if industry and industry != "All":
        query = query.filter(Startup.industry == industry)
    if saved_only:
        if not saved_ids:
            return []
        query = query.filter(Founder.id.in_(saved_ids))
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Founder.name.ilike(pattern)
            | Founder.designation.ilike(pattern)
            | Startup.name.ilike(pattern)
        )

    founders = query.order_by(Founder.name.asc()).all()
    return [_serialize_founder(f, saved_ids) for f in founders]


@router.get("/{founder_id}", response_model=FounderResponse)
def get_founder(
    founder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    founder = (
        db.query(Founder)
        .options(joinedload(Founder.startup), selectinload(Founder.sources))
        .filter(Founder.id == founder_id)
        .first()
    )
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    is_saved = (
        db.query(SavedFounder)
        .filter(SavedFounder.user_id == current_user.id, SavedFounder.founder_id == founder_id)
        .first()
        is not None
    )
    return _serialize_founder(founder, {founder_id} if is_saved else set())


@router.post("", response_model=FounderResponse, status_code=status.HTTP_201_CREATED)
def create_founder(
    payload: FounderCreate,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    startup = db.query(Startup).filter(Startup.id == payload.startup_id).first()
    if not startup:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Startup not found")

    existing = db.query(Founder).filter(Founder.founder_code == payload.founder_code).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Founder code '{payload.founder_code}' already exists",
        )

    data = payload.model_dump()
    if not data.get("public_email") and data.get("email_verification_status") == "Not checked":
        data["email_verification_status"] = "Unavailable"

    founder = Founder(**data)
    db.add(founder)
    db.flush()
    if payload.linkedin_url or startup.source_url:
        db.add(
            FounderSource(
                founder_id=founder.id,
                source_name="Manual Admin Entry",
                source_url=payload.linkedin_url or startup.source_url,
                notes=payload.email_source,
                verified_at=payload.verification_date,
            )
        )
    db.commit()
    db.refresh(founder)
    return _serialize_founder(founder, set())


@router.put("/{founder_id}", response_model=FounderResponse)
def update_founder(
    founder_id: int,
    payload: FounderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    founder = (
        db.query(Founder)
        .options(joinedload(Founder.startup), selectinload(Founder.sources))
        .filter(Founder.id == founder_id)
        .first()
    )
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        if key == "public_email" and isinstance(value, str):
            value = value.strip() or None
        setattr(founder, key, value)

    db.commit()
    db.refresh(founder)
    is_saved = (
        db.query(SavedFounder)
        .filter(SavedFounder.user_id == current_user.id, SavedFounder.founder_id == founder_id)
        .first()
        is not None
    )
    return _serialize_founder(founder, {founder_id} if is_saved else set())


@router.delete("/{founder_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_founder(
    founder_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")
    db.delete(founder)
    db.commit()


@router.post("/{founder_id}/save", status_code=status.HTTP_200_OK)
def save_founder(
    founder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    founder = db.query(Founder).filter(Founder.id == founder_id).first()
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    existing = (
        db.query(SavedFounder)
        .filter(SavedFounder.user_id == current_user.id, SavedFounder.founder_id == founder_id)
        .first()
    )
    if not existing:
        db.add(SavedFounder(user_id=current_user.id, founder_id=founder_id))
        db.commit()
    return {"saved": True, "founder_id": founder_id}


@router.delete("/{founder_id}/save", status_code=status.HTTP_200_OK)
def unsave_founder(
    founder_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    existing = (
        db.query(SavedFounder)
        .filter(SavedFounder.user_id == current_user.id, SavedFounder.founder_id == founder_id)
        .first()
    )
    if existing:
        db.delete(existing)
        db.commit()
    return {"saved": False, "founder_id": founder_id}

