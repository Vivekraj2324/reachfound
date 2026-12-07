from typing import List, Optional, Set

from sqlalchemy.orm import Session

from app.core.database import transaction_scope
from app.core.exceptions import ConflictError, NotFoundError
from app.models.models import Founder
from app.repositories import FounderRepository, StartupRepository
from app.schemas.startup import FounderCreate, FounderResponse, FounderUpdate


def serialize_founder(founder: Founder, saved_ids: Set[int]) -> FounderResponse:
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


class FounderService:
    """Business logic for founder directory, provenance, and user bookmarks."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.founders = FounderRepository(db)
        self.startups = StartupRepository(db)

    def list_founders(
        self,
        *,
        user_id: int,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        startup_id: Optional[int] = None,
        saved_only: bool = False,
    ) -> List[FounderResponse]:
        saved_ids = self.founders.get_saved_ids_for_user(user_id)
        founders = self.founders.list_filtered(
            search=search,
            industry=industry,
            startup_id=startup_id,
            saved_ids=saved_ids if saved_only else None,
        )
        return [serialize_founder(f, saved_ids) for f in founders]

    def get_founder(self, founder_id: int, user_id: int) -> FounderResponse:
        founder = self.founders.get_by_id(founder_id)
        if not founder:
            raise NotFoundError("Founder not found")
        is_saved = self.founders.is_saved_by_user(user_id, founder_id)
        return serialize_founder(founder, {founder_id} if is_saved else set())

    def create_founder(self, payload: FounderCreate) -> FounderResponse:
        startup = self.startups.get_by_id(payload.startup_id)
        if not startup:
            raise NotFoundError("Startup not found")

        if self.founders.get_by_code(payload.founder_code):
            raise ConflictError(f"Founder code '{payload.founder_code}' already exists")

        data = payload.model_dump()
        if not data.get("public_email") and data.get("email_verification_status") == "Not checked":
            data["email_verification_status"] = "Unavailable"

        with transaction_scope(self.db):
            founder = self.founders.create(data)
            if payload.linkedin_url or startup.source_url:
                self.founders.add_source(
                    founder_id=founder.id,
                    source_name="Manual Admin Entry",
                    source_url=payload.linkedin_url or startup.source_url,
                    notes=payload.email_source,
                    verified_at=payload.verification_date,
                )

        loaded = self.founders.get_by_id(founder.id)
        return serialize_founder(loaded or founder, set())

    def update_founder(
        self, founder_id: int, payload: FounderUpdate, user_id: int
    ) -> FounderResponse:
        founder = self.founders.get_by_id(founder_id)
        if not founder:
            raise NotFoundError("Founder not found")

        updates = payload.model_dump(exclude_unset=True)
        if "public_email" in updates and isinstance(updates["public_email"], str):
            updates["public_email"] = updates["public_email"].strip() or None

        with transaction_scope(self.db):
            self.founders.update(founder, updates)

        self.db.refresh(founder)
        is_saved = self.founders.is_saved_by_user(user_id, founder_id)
        return serialize_founder(founder, {founder_id} if is_saved else set())

    def delete_founder(self, founder_id: int) -> None:
        founder = self.founders.get_by_id(founder_id, with_relations=False)
        if not founder:
            raise NotFoundError("Founder not found")
        with transaction_scope(self.db):
            self.founders.delete(founder)

    def save_founder(self, founder_id: int, user_id: int) -> dict:
        founder = self.founders.get_by_id(founder_id, with_relations=False)
        if not founder:
            raise NotFoundError("Founder not found")
        with transaction_scope(self.db):
            self.founders.save_for_user(user_id, founder_id)
        return {"saved": True, "founder_id": founder_id}

    def unsave_founder(self, founder_id: int, user_id: int) -> dict:
        with transaction_scope(self.db):
            self.founders.unsave_for_user(user_id, founder_id)
        return {"saved": False, "founder_id": founder_id}

