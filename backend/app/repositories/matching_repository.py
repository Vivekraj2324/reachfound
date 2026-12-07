from typing import List, Optional, Set, Tuple

from sqlalchemy.orm import Session, joinedload

from app.models.models import Founder, FounderMatch, Startup


class MatchingRepository:
    """Data-access operations for user-scoped founder matches."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_for_user_and_founder(self, user_id: int, founder_id: int) -> Optional[FounderMatch]:
        return (
            self.db.query(FounderMatch)
            .filter(FounderMatch.user_id == user_id, FounderMatch.founder_id == founder_id)
            .first()
        )

    def count_for_user(self, user_id: int) -> int:
        return self.db.query(FounderMatch).filter(FounderMatch.user_id == user_id).count()

    def top_matches_for_user(self, user_id: int, limit: int = 5) -> List[FounderMatch]:
        return (
            self.db.query(FounderMatch)
            .options(joinedload(FounderMatch.founder).joinedload(Founder.startup))
            .filter(FounderMatch.user_id == user_id)
            .order_by(FounderMatch.total_score.desc())
            .limit(limit)
            .all()
        )

    def query_results(
        self,
        *,
        user_id: int,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        min_score: float = 0.0,
        saved_ids: Optional[Set[int]] = None,
        sort_by: str = "relevance",
        page: int = 1,
        page_size: int = 10,
    ) -> Tuple[int, List[FounderMatch]]:
        query = (
            self.db.query(FounderMatch)
            .join(Founder)
            .join(Startup)
            .options(joinedload(FounderMatch.founder).joinedload(Founder.startup))
            .filter(FounderMatch.user_id == user_id)
        )

        if industry and industry != "All":
            query = query.filter(Startup.industry == industry)
        if min_score > 0.0:
            query = query.filter(FounderMatch.total_score >= min_score)
        if saved_ids is not None:
            if not saved_ids:
                return 0, []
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
        items = query.offset((page - 1) * page_size).limit(page_size).all()
        return total, items

