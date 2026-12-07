from typing import Any, Dict, List, Optional

from sqlalchemy.orm import Session, joinedload

from app.models.models import EmailDraft, EmailVerification, Founder


class EmailRepository:
    """Data-access operations for email drafts and email verification audit records."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def count_drafts_for_user(self, user_id: int) -> int:
        return self.db.query(EmailDraft).filter(EmailDraft.user_id == user_id).count()

    def list_drafts_for_user(self, user_id: int) -> List[EmailDraft]:
        return (
            self.db.query(EmailDraft)
            .options(joinedload(EmailDraft.founder).joinedload(Founder.startup))
            .filter(EmailDraft.user_id == user_id)
            .order_by(EmailDraft.updated_at.desc())
            .all()
        )

    def get_draft_by_id_for_user(
        self, draft_id: int, user_id: int, *, with_relations: bool = True
    ) -> Optional[EmailDraft]:
        query = self.db.query(EmailDraft)
        if with_relations:
            query = query.options(joinedload(EmailDraft.founder).joinedload(Founder.startup))
        return query.filter(EmailDraft.id == draft_id, EmailDraft.user_id == user_id).first()

    def create_draft(
        self,
        *,
        user_id: int,
        founder_id: int,
        subject: str,
        body: str,
        tone: str,
        status: str,
        common_ground: List[str],
        is_ai_generated: bool,
    ) -> EmailDraft:
        draft = EmailDraft(
            user_id=user_id,
            founder_id=founder_id,
            subject=subject,
            body=body,
            tone=tone,
            status=status,
            common_ground=common_ground,
            is_ai_generated=is_ai_generated,
        )
        self.db.add(draft)
        self.db.flush()
        return draft

    def update_draft(self, draft: EmailDraft, updates: Dict[str, Any]) -> EmailDraft:
        for key, value in updates.items():
            setattr(draft, key, value)
        self.db.flush()
        return draft

    def delete_draft(self, draft: EmailDraft) -> None:
        self.db.delete(draft)
        self.db.flush()

    def create_verification_record(
        self,
        *,
        founder_id: Optional[int],
        email: str,
        syntax_valid: bool,
        domain_valid: bool,
        mx_records: List[str],
        verification_status: str,
        source: Optional[str],
        notes: Optional[str],
    ) -> EmailVerification:
        record = EmailVerification(
            founder_id=founder_id,
            email=email,
            syntax_valid=syntax_valid,
            domain_valid=domain_valid,
            mx_records=mx_records,
            verification_status=verification_status,
            source=source,
            notes=notes,
        )
        self.db.add(record)
        self.db.flush()
        return record

