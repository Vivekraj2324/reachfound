from datetime import date
from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session, selectinload

from app.models.models import Startup, StartupSource


class StartupRepository:
    """Data-access operations for startups and startup provenance records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def count(self) -> int:
        return self.db.query(Startup).count()

    def list_filtered(
        self,
        *,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        stage: Optional[str] = None,
        verification_status: Optional[str] = None,
    ) -> List[Startup]:
        query = self.db.query(Startup).options(
            selectinload(Startup.founders),
            selectinload(Startup.sources),
        )
        if industry and industry != "All":
            query = query.filter(Startup.industry == industry)
        if stage and stage != "All":
            query = query.filter(Startup.stage == stage)
        if verification_status and verification_status != "All":
            query = query.filter(Startup.verification_status == verification_status)
        if search:
            pattern = f"%{search.strip()}%"
            query = query.filter(
                Startup.name.ilike(pattern)
                | Startup.description.ilike(pattern)
                | Startup.headquarters.ilike(pattern)
                | Startup.industry.ilike(pattern)
            )
        return query.order_by(Startup.name.asc()).all()

    def get_by_id(self, startup_id: int) -> Optional[Startup]:
        return (
            self.db.query(Startup)
            .options(selectinload(Startup.founders), selectinload(Startup.sources))
            .filter(Startup.id == startup_id)
            .first()
        )

    def get_by_code(self, startup_code: str) -> Optional[Startup]:
        return self.db.query(Startup).filter(Startup.startup_code == startup_code).first()

    def create(self, data: Dict[str, Any]) -> Startup:
        startup = Startup(**data)
        self.db.add(startup)
        self.db.flush()
        return startup

    def add_source(
        self,
        *,
        startup_id: int,
        source_name: str,
        source_url: Optional[str],
        verified_at: Optional[date] = None,
    ) -> StartupSource:
        src = StartupSource(
            startup_id=startup_id,
            source_name=source_name,
            source_url=source_url,
            verified_at=verified_at,
        )
        self.db.add(src)
        self.db.flush()
        return src

    def update(self, startup: Startup, updates: Dict[str, Any]) -> Startup:
        for key, value in updates.items():
            setattr(startup, key, value)
        self.db.flush()
        return startup

    def delete(self, startup: Startup) -> None:
        self.db.delete(startup)
        self.db.flush()

