from typing import Optional, Set

from sqlalchemy.orm import Session

from app.core.exceptions import ValidationError
from app.models.models import FounderMatch
from app.repositories import FounderRepository, MatchingRepository, ProfileRepository
from app.schemas.matching import FounderMatchResponse, MatchDiscoverRequest, MatchListResponse
from app.services.matching_engine import run_founder_matching


def serialize_match(match: FounderMatch, saved_ids: Set[int]) -> FounderMatchResponse:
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


class MatchingService:
    """Business orchestration for candidate-founder matching and paginated queries."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.profiles = ProfileRepository(db)
        self.founders = FounderRepository(db)
        self.matches = MatchingRepository(db)

    def discover(self, user_id: int, payload: Optional[MatchDiscoverRequest] = None) -> MatchListResponse:
        profile = self.profiles.get_by_user_id(user_id)
        if not profile:
            raise ValidationError("Please complete your candidate profile or upload a resume first")

        use_semantic = payload.use_semantic if payload else None
        run_founder_matching(self.db, user_id, profile, use_semantic=use_semantic)
        return self.get_results(user_id=user_id, page=1, page_size=10)

    def get_results(
        self,
        *,
        user_id: int,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        min_score: float = 0.0,
        saved_only: bool = False,
        sort_by: str = "relevance",
        page: int = 1,
        page_size: int = 10,
    ) -> MatchListResponse:
        saved_ids = self.founders.get_saved_ids_for_user(user_id)
        total, rows = self.matches.query_results(
            user_id=user_id,
            search=search,
            industry=industry,
            min_score=min_score,
            saved_ids=saved_ids if saved_only else None,
            sort_by=sort_by,
            page=page,
            page_size=page_size,
        )
        return MatchListResponse(
            total=total,
            page=page,
            page_size=page_size,
            items=[serialize_match(m, saved_ids) for m in rows],
        )

