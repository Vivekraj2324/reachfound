from typing import List

from sqlalchemy.orm import Session

from app.core.database import transaction_scope
from app.core.exceptions import (
    ExternalServiceError,
    ForbiddenError,
    NotFoundError,
    ValidationError,
)
from app.models.models import EmailDraft, User
from app.repositories import (
    EmailRepository,
    FounderRepository,
    MatchingRepository,
    OutreachRepository,
    ProfileRepository,
)
from app.schemas.email import (
    EmailDraftResponse,
    EmailDraftSaveRequest,
    EmailDraftUpdateRequest,
    EmailGeneratedResult,
    EmailGenerateRequest,
    EmailVerificationRequest,
    EmailVerificationResponse,
    TestEmailSendRequest,
    TestEmailSendResponse,
    VerificationCostCalcRequest,
    VerificationCostCalcResponse,
)
from app.services.email_generator import generate_personalized_email
from app.services.email_sender import send_safe_test_email
from app.services.email_verifier import (
    calculate_verification_cost,
    verify_email_address,
)


def serialize_draft(draft: EmailDraft) -> EmailDraftResponse:
    return EmailDraftResponse(
        id=draft.id,
        user_id=draft.user_id,
        founder_id=draft.founder_id,
        founder_name=draft.founder.name,
        startup_name=draft.founder.startup.name,
        subject=draft.subject,
        body=draft.body,
        tone=draft.tone,
        status=draft.status,
        common_ground=draft.common_ground or [],
        is_ai_generated=draft.is_ai_generated,
        created_at=draft.created_at,
        updated_at=draft.updated_at,
    )


class EmailService:
    """Outreach email generation, draft lifecycle, verification, and locked test sending."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.emails = EmailRepository(db)
        self.founders = FounderRepository(db)
        self.profiles = ProfileRepository(db)
        self.matches = MatchingRepository(db)
        self.outreach = OutreachRepository(db)

    def generate_email(
        self, user_id: int, payload: EmailGenerateRequest
    ) -> EmailGeneratedResult:
        founder = self.founders.get_by_id(payload.founder_id)
        if not founder:
            raise NotFoundError("Founder not found")

        profile = self.profiles.get_by_user_id(user_id)
        if not profile:
            raise ValidationError("Candidate profile not found")

        match = self.matches.get_for_user_and_founder(user_id, founder.id)
        result = generate_personalized_email(
            profile=profile,
            founder=founder,
            startup=founder.startup,
            match=match,
            tone=payload.tone,
            selected_project_title=payload.selected_project_title,
            custom_note=payload.custom_note,
        )
        return EmailGeneratedResult(**result)

    def list_drafts(self, user_id: int) -> List[EmailDraftResponse]:
        return [serialize_draft(d) for d in self.emails.list_drafts_for_user(user_id)]

    def save_draft(
        self, user_id: int, payload: EmailDraftSaveRequest
    ) -> EmailDraftResponse:
        founder = self.founders.get_by_id(payload.founder_id)
        if not founder:
            raise NotFoundError("Founder not found")

        with transaction_scope(self.db):
            draft = self.emails.create_draft(
                user_id=user_id,
                founder_id=payload.founder_id,
                subject=payload.subject.strip(),
                body=payload.body.strip(),
                tone=payload.tone,
                status=payload.status,
                common_ground=payload.common_ground,
                is_ai_generated=payload.is_ai_generated,
            )

        loaded = self.emails.get_draft_by_id_for_user(draft.id, user_id)
        return serialize_draft(loaded or draft)

    def update_draft(
        self, user_id: int, draft_id: int, payload: EmailDraftUpdateRequest
    ) -> EmailDraftResponse:
        draft = self.emails.get_draft_by_id_for_user(draft_id, user_id)
        if not draft:
            raise NotFoundError("Draft not found")

        with transaction_scope(self.db):
            self.emails.update_draft(draft, payload.model_dump(exclude_unset=True))

        self.db.refresh(draft)
        return serialize_draft(draft)

    def delete_draft(self, user_id: int, draft_id: int) -> None:
        draft = self.emails.get_draft_by_id_for_user(draft_id, user_id, with_relations=False)
        if not draft:
            raise NotFoundError("Draft not found")
        with transaction_scope(self.db):
            self.emails.delete_draft(draft)

    def send_test_email(
        self, user: User, payload: TestEmailSendRequest
    ) -> TestEmailSendResponse:
        # Strict safety lock: test emails can only be sent to the authenticated user's own email.
        if payload.recipient_email.lower().strip() != user.email.lower().strip():
            raise ForbiddenError(
                f"Safety restriction: test emails can only be sent to your own registered email ({user.email}). "
                "Sending to founders is disabled."
            )

        if not payload.confirmed:
            raise ValidationError("Explicit confirmation is required before sending a test email.")

        founder = self.founders.get_by_id(payload.founder_id)
        if not founder:
            raise NotFoundError("Founder not found")

        draft = None
        if payload.draft_id:
            draft = self.emails.get_draft_by_id_for_user(
                payload.draft_id, user.id, with_relations=False
            )
            if not draft:
                raise NotFoundError("Draft not found")

        try:
            is_simulated, smtp_result, sent_at = send_safe_test_email(
                recipient_email=user.email,
                subject=payload.subject.strip(),
                body=payload.body.strip(),
            )
        except RuntimeError as exc:
            raise ExternalServiceError(str(exc)) from exc

        with transaction_scope(self.db):
            if draft:
                self.emails.update_draft(draft, {"status": "Test sent"})

            event = self.outreach.create(
                {
                    "user_id": user.id,
                    "founder_id": founder.id,
                    "draft_id": draft.id if draft else None,
                    "status": "Test sent",
                    "recipient_email": user.email,
                    "subject": payload.subject.strip(),
                    "body": payload.body.strip(),
                    "sent_at": sent_at,
                    "smtp_result": smtp_result,
                    "is_simulated": is_simulated,
                    "notes": f"Safe test send targeting your own inbox for {founder.name} ({founder.startup.name})",
                }
            )

        self.db.refresh(event)
        return TestEmailSendResponse(
            outreach_event_id=event.id,
            recipient_email=user.email,
            subject=event.subject or payload.subject,
            status=event.status,
            is_simulated=is_simulated,
            smtp_result=smtp_result,
            sent_at=sent_at,
        )

    def verify_email(self, payload: EmailVerificationRequest) -> EmailVerificationResponse:
        syntax_valid, domain_valid, mx_records, v_status, notes = verify_email_address(
            payload.email, check_mx=payload.check_mx
        )
        normalized = payload.email.lower().strip()

        with transaction_scope(self.db):
            if payload.founder_id:
                founder = self.founders.get_by_id(payload.founder_id, with_relations=False)
                if not founder:
                    raise NotFoundError("Founder not found")
                updates = {
                    "public_email": normalized,
                    "email_verification_status": v_status,
                }
                if payload.source:
                    updates["email_source"] = payload.source
                self.founders.update(founder, updates)

            record = self.emails.create_verification_record(
                founder_id=payload.founder_id,
                email=normalized,
                syntax_valid=syntax_valid,
                domain_valid=domain_valid,
                mx_records=mx_records,
                verification_status=v_status,
                source=payload.source,
                notes=notes,
            )

        self.db.refresh(record)
        return EmailVerificationResponse(
            id=record.id,
            founder_id=record.founder_id,
            email=record.email,
            syntax_valid=record.syntax_valid,
            domain_valid=record.domain_valid,
            mx_records=record.mx_records or [],
            verification_status=record.verification_status,
            source=record.source,
            checked_at=record.checked_at,
            notes=record.notes,
        )

    @staticmethod
    def calculate_cost(payload: VerificationCostCalcRequest) -> VerificationCostCalcResponse:
        return VerificationCostCalcResponse(
            **calculate_verification_cost(
                founders_count=payload.founders_count,
                discovery_cost_per_contact=payload.discovery_cost_per_contact,
                verification_cost_per_contact=payload.verification_cost_per_contact,
            )
        )
