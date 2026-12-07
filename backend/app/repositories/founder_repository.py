from datetime import date
from typing import Any, Dict, List, Optional, Set

from sqlalchemy.orm import Session, joinedload, selectinload

from app.models.models import Founder, FounderSource, SavedFounder, Startup


class FounderRepository:
    """Data-access operations for founders, provenance sources, and saved bookmarks."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def count(self) -> int:
        return self.db.query(Founder).count()

    def get_saved_ids_for_user(self, user_id: int) -> Set[int]:
        return {
            row.founder_id
            for row in self.db.query(SavedFounder.founder_id)
            .filter(SavedFounder.user_id == user_id)
            .all()
        }

    def count_saved_for_user(self, user_id: int) -> int:
        return self.db.query(SavedFounder).filter(SavedFounder.user_id == user_id).count()

    def is_saved_by_user(self, user_id: int, founder_id: int) -> bool:
        return (
            self.db.query(SavedFounder)
            .filter(SavedFounder.user_id == user_id, SavedFounder.founder_id == founder_id)
            .first()
            is not None
        )

    def save_for_user(self, user_id: int, founder_id: int) -> None:
        existing = (
            self.db.query(SavedFounder)
            .filter(SavedFounder.user_id == user_id, SavedFounder.founder_id == founder_id)
            .first()
        )
        if not existing:
            self.db.add(SavedFounder(user_id=user_id, founder_id=founder_id))
            self.db.flush()

    def unsave_for_user(self, user_id: int, founder_id: int) -> None:
        existing = (
            self.db.query(SavedFounder)
            .filter(SavedFounder.user_id == user_id, SavedFounder.founder_id == founder_id)
            .first()
        )
        if existing:
            self.db.delete(existing)
            self.db.flush()

    def list_filtered(
        self,
        *,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        startup_id: Optional[int] = None,
        saved_ids: Optional[Set[int]] = None,
    ) -> List[Founder]:
        query = (
            self.db.query(Founder)
            .join(Startup)
            .options(joinedload(Founder.startup), selectinload(Founder.sources))
        )
        if startup_id:
            query = query.filter(Founder.startup_id == startup_id)
        if industry and industry != "All":
            query = query.filter(Startup.industry == industry)
        if saved_ids is not None:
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
        return query.order_by(Founder.name.asc()).all()

    def get_by_id(self, founder_id: int, *, with_relations: bool = True) -> Optional[Founder]:
        query = self.db.query(Founder)
        if with_relations:
            query = query.options(joinedload(Founder.startup), selectinload(Founder.sources))
        return query.filter(Founder.id == founder_id).first()

    def get_by_code(self, founder_code: str) -> Optional[Founder]:
        return self.db.query(Founder).filter(Founder.founder_code == founder_code).first()

    def create(self, data: Dict[str, Any]) -> Founder:
        founder = Founder(**data)
        self.db.add(founder)
        self.db.flush()
        return founder

    def add_source(
        self,
        *,
        founder_id: int,
        source_name: str,
        source_url: Optional[str],
        notes: Optional[str] = None,
        verified_at: Optional[date] = None,
    ) -> FounderSource:
        src = FounderSource(
            founder_id=founder_id,
            source_name=source_name,
            source_url=source_url,
            notes=notes,
            verified_at=verified_at,
        )
        self.db.add(src)
        self.db.flush()
        return src

    def update(self, founder: Founder, updates: Dict[str, Any]) -> Founder:
        for key, value in updates.items():
            setattr(founder, key, value)
        self.db.flush()
        return founder

    def delete(self, founder: Founder) -> None:
        self.db.delete(founder)
        self.db.flush()

