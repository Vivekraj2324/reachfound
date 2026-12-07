from datetime import date
from typing import List, Optional

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import transaction_scope
from app.core.exceptions import NotFoundError
from app.models.models import OutreachEvent, User
from app.repositories import (
    EmailRepository,
    FounderRepository,
    OutreachRepository,
    UserRepository,
)
from app.schemas.outreach import (
    OutreachCreateRequest,
    OutreachEventResponse,
    OutreachUpdateRequest,
    UserSettingsResponse,
    UserSettingsUpdate,
)


def serialize_outreach(event: OutreachEvent) -> OutreachEventResponse:
    founder = event.founder
    startup = founder.startup
    return OutreachEventResponse(
        id=event.id,
        user_id=event.user_id,
        founder_id=event.founder_id,
        founder_name=founder.name,
        founder_designation=founder.designation,
        startup_id=startup.id,
        startup_name=startup.name,
        startup_industry=startup.industry,
        draft_id=event.draft_id,
        status=event.status,
        recipient_email=event.recipient_email,
        subject=event.subject,
        body=event.body,
        sent_at=event.sent_at,
        smtp_result=event.smtp_result,
        is_simulated=event.is_simulated,
        follow_up_date=event.follow_up_date,
        notes=event.notes,
        created_at=event.created_at,
        updated_at=event.updated_at,
    )


class OutreachService:
    """User-scoped outreach CRM events and settings management."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.outreach = OutreachRepository(db)
        self.founders = FounderRepository(db)
        self.emails = EmailRepository(db)
        self.users = UserRepository(db)

    def list_outreach(
        self,
        *,
        user_id: int,
        status_filter: Optional[str] = None,
        search: Optional[str] = None,
        date_from: Optional[date] = None,
        date_to: Optional[date] = None,
    ) -> List[OutreachEventResponse]:
        events = self.outreach.list_for_user(
            user_id=user_id,
            status_filter=status_filter,
            search=search,
            date_from=date_from,
            date_to=date_to,
        )
        return [serialize_outreach(e) for e in events]

    def create_outreach(
        self, user_id: int, payload: OutreachCreateRequest
    ) -> OutreachEventResponse:
        founder = self.founders.get_by_id(payload.founder_id)
        if not founder:
            raise NotFoundError("Founder not found")

        if payload.draft_id:
            draft = self.emails.get_draft_by_id_for_user(
                payload.draft_id, user_id, with_relations=False
            )
            if not draft:
                raise NotFoundError("Draft not found")

        with transaction_scope(self.db):
            event = self.outreach.create(
                {
                    "user_id": user_id,
                    "founder_id": payload.founder_id,
                    "draft_id": payload.draft_id,
                    "status": payload.status,
                    "subject": payload.subject,
                    "body": payload.body,
                    "follow_up_date": payload.follow_up_date,
                    "notes": payload.notes,
                }
            )

        loaded = self.outreach.get_by_id_for_user(event.id, user_id)
        return serialize_outreach(loaded or event)

    def update_outreach(
        self, user_id: int, outreach_id: int, payload: OutreachUpdateRequest
    ) -> OutreachEventResponse:
        event = self.outreach.get_by_id_for_user(outreach_id, user_id)
        if not event:
            raise NotFoundError("Outreach record not found")

        with transaction_scope(self.db):
            self.outreach.update(event, payload.model_dump(exclude_unset=True))

        self.db.refresh(event)
        return serialize_outreach(event)

    def delete_outreach(self, user_id: int, outreach_id: int) -> None:
        event = self.outreach.get_by_id_for_user(outreach_id, user_id, with_relations=False)
        if not event:
            raise NotFoundError("Outreach record not found")
        with transaction_scope(self.db):
            self.outreach.delete(event)

    def get_user_settings(self, user: User) -> UserSettingsResponse:
        app_settings = get_settings()
        row = self.users.get_settings(user.id)
        if not row:
            with transaction_scope(self.db):
                row = self.users.create_settings(user.id)
            self.db.refresh(row)

        return UserSettingsResponse(
            preferred_tone=row.preferred_tone,
            default_daily_goal=row.default_daily_goal,
            show_demo_banner=row.show_demo_banner,
            smtp_configured=app_settings.smtp_configured,
            user_email=user.email,
            updated_at=row.updated_at,
        )

    def update_user_settings(
        self, user: User, payload: UserSettingsUpdate
    ) -> UserSettingsResponse:
        app_settings = get_settings()
        row = self.users.get_settings(user.id)

        with transaction_scope(self.db):
            if not row:
                row = self.users.create_settings(user.id)
            for key, value in payload.model_dump(exclude_unset=True).items():
                setattr(row, key, value)

        self.db.refresh(row)
        return UserSettingsResponse(
            preferred_tone=row.preferred_tone,
            default_daily_goal=row.default_daily_goal,
            show_demo_banner=row.show_demo_banner,
            smtp_configured=app_settings.smtp_configured,
            user_email=user.email,
            updated_at=row.updated_at,
        )

