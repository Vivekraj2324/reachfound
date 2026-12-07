from typing import Optional

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.matching import MatchDiscoverRequest, MatchListResponse
from app.services.matching_service import MatchingService

router = APIRouter(prefix="/matching", tags=["Founder Matching"])


def get_matching_service(db: Session = Depends(get_db)) -> MatchingService:
    return MatchingService(db)


@router.post("/discover", response_model=MatchListResponse)
def discover_matches(
    payload: Optional[MatchDiscoverRequest] = None,
    service: MatchingService = Depends(get_matching_service),
    current_user: User = Depends(get_current_user),
):
    return service.discover(current_user.id, payload)


@router.get("/results", response_model=MatchListResponse)
def get_match_results(
    search: Optional[str] = Query(default=None),
    industry: Optional[str] = Query(default=None),
    min_score: float = Query(default=0.0, ge=0.0, le=100.0),
    saved_only: bool = Query(default=False),
    sort_by: str = Query(default="relevance", pattern="^(relevance|name|startup)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    service: MatchingService = Depends(get_matching_service),
    current_user: User = Depends(get_current_user),
):
    return service.get_results(
        user_id=current_user.id,
        search=search,
        industry=industry,
        min_score=min_score,
        saved_only=saved_only,
        sort_by=sort_by,
        page=page,
        page_size=page_size,
    )
