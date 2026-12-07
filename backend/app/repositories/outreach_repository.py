from datetime import date, datetime, time, timezone
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.models import Founder, OutreachEvent, Startup


class OutreachRepository:
    """Data-access operations for user-scoped outreach events."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def list_for_user(
        self,
        *,
        user_id: int,
        status_filter: Optional[str] = None,
        search: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
    ) -> List[OutreachEvent]:
        query = (
            self.db.query(OutreachEvent)
            .join(Founder)
            .join(Startup)
            .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
            .filter(OutreachEvent.user_id == user_id)
        )
        if status_filter and status_filter != "All":
            query = query.filter(OutreachEvent.status == status_filter)
        if search:
            pattern = f"%{search.strip()}%"
            query = query.filter(
                Founder.name.ilike(pattern)
                | Startup.name.ilike(pattern)
                | OutreachEvent.subject.ilike(pattern)
                | OutreachEvent.notes.ilike(pattern)
            )
        if date_from:
            start_dt = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
            query = query.filter(OutreachEvent.created_at >= start_dt)
        if date_to:
            end_dt = datetime.combine(date_to, time.max, tzinfo=timezone.utc)
            query = query.filter(OutreachEvent.created_at <= end_dt)

        return query.order_by(OutreachEvent.updated_at.desc()).all()

    def get_all_for_user(self, user_id: int) -> List[OutreachEvent]:
        return (
            self.db.query(OutreachEvent)
            .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
            .filter(OutreachEvent.user_id == user_id)
            .order_by(OutreachEvent.updated_at.desc())
            .all()
        )

    def get_by_id_for_user(
        self, outreach_id: int, user_id: int, *, with_relations: bool = True
    ) -> Optional[OutreachEvent]:
        query = self.db.query(OutreachEvent)
        if with_relations:
            query = query.options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
        return query.filter(
            OutreachEvent.id == outreach_id,
            OutreachEvent.user_id == user_id,
        ).first()

    def create(self, data: Dict[str, Any]) -> OutreachEvent:
        event = OutreachEvent(**data)
        self.db.add(event)
        self.db.flush()
        return event

    def update(self, event: OutreachEvent, updates: Dict[str, Any]) -> OutreachEvent:
        for key, value in updates.items():
            setattr(event, key, value)
        self.db.flush()
        return event

    def delete(self, event: OutreachEvent) -> None:
        self.db.delete(event)
        self.db.flush()

