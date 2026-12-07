from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import CandidateProfile, Founder, FounderMatch, SavedFounder, Startup, User
from app.schemas.matching import FounderMatchResponse, MatchDiscoverRequest, MatchListResponse
from app.services.matching_engine import run_founder_matching

router = APIRouter(prefix="/matching", tags=["Founder Matching"])


def _serialize_match(match: FounderMatch, saved_ids: set[int]) -> FounderMatchResponse:
    founder = match.founder
    startup = founder.startup
    return FounderMatchResponse(
        founder_id=founder.id,
        founder_code=founder.founder_code,
        founder_name=founder.name,
        founder_designation=founder.designation,
        startup_id=startup.id,
        startup_name=startup.name,
        startup_website=startup.website,
        company_description=startup.description,
        industry=startup.industry,
        headquarters=startup.headquarters,
        stage=startup.stage,
        technologies=startup.technologies or [],
        careers_url=startup.careers_url,
        hiring_info_verified=startup.hiring_info_verified,
        match_percentage=match.total_score,
        skill_score=match.skill_score,
        industry_score=match.industry_score,
        project_score=match.project_score,
        goal_score=match.goal_score,
        match_category=match.match_category,
        matching_skills=match.matching_skills or [],
        common_ground=match.common_ground or [],
        explanation=match.explanation,
        linkedin_url=founder.linkedin_url,
        public_email=founder.public_email,
        email_verification_status=founder.email_verification_status,
        email_source=founder.email_source,
        source_url=startup.source_url,
        is_saved=founder.id in saved_ids,
        updated_at=match.updated_at,
    )


@router.post("/discover", response_model=MatchListResponse)
def discover_matches(
    payload: Optional[MatchDiscoverRequest] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    profile = (
        db.query(CandidateProfile)
        .filter(CandidateProfile.user_id == current_user.id)
        .first()
    )
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please complete your candidate profile or upload a resume first",
        )

    use_semantic = payload.use_semantic if payload else None
    run_founder_matching(db, current_user.id, profile, use_semantic=use_semantic)

    return get_match_results(
        search=None,
        industry=None,
        min_score=0.0,
        saved_only=False,
        sort_by="relevance",
        page=1,
        page_size=10,
        db=db,
        current_user=current_user,
    )


@router.get("/results", response_model=MatchListResponse)
def get_match_results(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    min_score: float = Query(default=0.0, ge=0.0, le=100.0),
    saved_only: bool = Query(default=False),
    sort_by: str = Query(default="relevance", pattern="^(relevance|name|startup)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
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
        db.query(FounderMatch)
        .join(Founder)
        .join(Startup)
        .options(joinedload(FounderMatch.founder).joinedload(Founder.startup))
        .filter(FounderMatch.user_id == current_user.id)
    )

    if industry and industry != "All":
        query = query.filter(Startup.industry == industry)
    if min_score > 0.0:
        query = query.filter(FounderMatch.total_score >= min_score)
    if saved_only:
        if not saved_ids:
            return MatchListResponse(total=0, page=page, page_size=page_size, items=[])
        query = query.filter(FounderMatch.founder_id.in_(saved_ids))
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Founder.name.ilike(pattern)
            | Founder.designation.ilike(pattern)
            | Startup.name.ilike(pattern)
            | Startup.description.ilike(pattern)
        )

    if sort_by == "name":
        query = query.order_by(Founder.name.asc())
    elif sort_by == "startup":
        query = query.order_by(Startup.name.asc())
    else:
        query = query.order_by(FounderMatch.total_score.desc(), Founder.id.asc())

    total = query.count()
    matches = query.offset((page - 1) * page_size).limit(page_size).all()

    return MatchListResponse(
        total=total,
        page=page,
        page_size=page_size,
        items=[_serialize_match(m, saved_ids) for m in matches],
    )

