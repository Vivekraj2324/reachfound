from typing import List, Optional

from sqlalchemy.orm import Session

from app.core.database import transaction_scope
from app.core.exceptions import ConflictError, NotFoundError, ValidationError
from app.models.models import Startup
from app.repositories import StartupRepository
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


def serialize_startup(startup: Startup) -> StartupResponse:
    return StartupResponse(
        id=startup.id,
        startup_code=startup.startup_code,
        name=startup.name,
        website=startup.website,
        industry=startup.industry,
        headquarters=startup.headquarters,
        description=startup.description,
        technologies=startup.technologies or [],
        stage=startup.stage,
        careers_url=startup.careers_url,
        hiring_info_verified=startup.hiring_info_verified,
        verification_status=startup.verification_status,
        source_url=startup.source_url,
        created_at=startup.created_at,
        updated_at=startup.updated_at,
        founder_count=len(startup.founders) if startup.founders is not None else 0,
        sources=startup.sources,
    )


class StartupService:
    """Business logic for startups, CSV ingestion, and research review workflows."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.startups = StartupRepository(db)

    def list_startups(
        self,
        *,
        search: Optional[str] = None,
        industry: Optional[str] = None,
        stage: Optional[str] = None,
        verification_status: Optional[str] = None,
    ) -> List[StartupResponse]:
        rows = self.startups.list_filtered(
            search=search,
            industry=industry,
            stage=stage,
            verification_status=verification_status,
        )
        return [serialize_startup(s) for s in rows]

    def create_startup(self, payload: StartupCreate) -> StartupResponse:
        if self.startups.get_by_code(payload.startup_code):
            raise ConflictError(f"Startup code '{payload.startup_code}' already exists")

        with transaction_scope(self.db):
            startup = self.startups.create(payload.model_dump())
            self.startups.add_source(
                startup_id=startup.id,
                source_name="Manual Admin Entry",
                source_url=payload.source_url,
            )

        loaded = self.startups.get_by_id(startup.id)
        return serialize_startup(loaded or startup)

    def update_startup(self, startup_id: int, payload: StartupUpdate) -> StartupResponse:
        startup = self.startups.get_by_id(startup_id)
        if not startup:
            raise NotFoundError("Startup not found")

        with transaction_scope(self.db):
            self.startups.update(startup, payload.model_dump(exclude_unset=True))

        self.db.refresh(startup)
        return serialize_startup(startup)

    def delete_startup(self, startup_id: int) -> None:
        startup = self.startups.get_by_id(startup_id)
        if not startup:
            raise NotFoundError("Startup not found")
        with transaction_scope(self.db):
            self.startups.delete(startup)

    def import_csv(self, entity_type: str, csv_bytes: bytes) -> CSVImportResponse:
        try:
            csv_text = csv_bytes.decode("utf-8")
        except UnicodeDecodeError as exc:
            raise ValidationError("CSV file must be UTF-8 encoded") from exc

        resolved_type = entity_type
        if resolved_type == "auto":
            header = csv_text.lstrip("\ufeff").splitlines()[0] if csv_text.strip() else ""
            resolved_type = "founders" if "founder_code" in header else "startups"

        if resolved_type == "startups":
            return import_startups_csv(self.db, csv_text)
        if resolved_type == "founders":
            return import_founders_csv(self.db, csv_text)
        raise ValidationError("kind must be 'auto', 'startups', or 'founders'")

    def preview_research(
        self,
        *,
        startups_bytes: Optional[bytes] = None,
        founders_bytes: Optional[bytes] = None,
    ) -> ResearchPreviewResponse:
        if startups_bytes is not None and founders_bytes is not None:
            try:
                startups_text = startups_bytes.decode("utf-8")
                founders_text = founders_bytes.decode("utf-8")
            except UnicodeDecodeError as exc:
                raise ValidationError("Research CSV files must be UTF-8 encoded") from exc
        else:
            s_path, f_path = get_workspace_research_csv_paths()
            if not s_path or not f_path:
                raise NotFoundError(
                    "Workspace research CSV files (data/indian_startups.csv and data/indian_founders.csv) not found."
                )
            startups_text = s_path.read_text(encoding="utf-8")
            founders_text = f_path.read_text(encoding="utf-8")

        return preview_research_csvs(
            self.db,
            startups_csv_text=startups_text,
            founders_csv_text=founders_text,
        )

    def import_research(self, payload: ResearchImportRequest) -> ResearchImportResponse:
        startup_rows = payload.startups
        founder_rows = payload.founders

        if (startup_rows is None or founder_rows is None) and payload.use_workspace_csvs:
            preview = self.preview_research()
            if startup_rows is None:
                startup_rows = preview.startups
            if founder_rows is None:
                founder_rows = preview.founders

        return import_reviewed_research(
            self.db,
            startup_rows=startup_rows or [],
            founder_rows=founder_rows or [],
            include_pending=payload.include_pending,
        )
