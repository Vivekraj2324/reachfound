from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    CandidateProfile,
    EmailDraft,
    EmailVerification,
    Founder,
    FounderMatch,
    OutreachEvent,
    User,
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

router = APIRouter(prefix="/emails", tags=["Email Studio & Verification"])


def _serialize_draft(draft: EmailDraft) -> EmailDraftResponse:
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


@router.post("/generate", response_model=EmailGeneratedResult)
def generate_email(
    payload: EmailGenerateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    founder = (
        db.query(Founder)
        .options(joinedload(Founder.startup))
        .filter(Founder.id == payload.founder_id)
        .first()
    )
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    profile = (
        db.query(CandidateProfile)
        .filter(CandidateProfile.user_id == current_user.id)
        .first()
    )
    if not profile:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Candidate profile not found",
        )

    match = (
        db.query(FounderMatch)
        .filter(
            FounderMatch.user_id == current_user.id,
            FounderMatch.founder_id == founder.id,
        )
        .first()
    )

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


@router.get("/drafts", response_model=List[EmailDraftResponse])
def list_drafts(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    drafts = (
        db.query(EmailDraft)
        .options(joinedload(EmailDraft.founder).joinedload(Founder.startup))
        .filter(EmailDraft.user_id == current_user.id)
        .order_by(EmailDraft.updated_at.desc())
        .all()
    )
    return [_serialize_draft(d) for d in drafts]


@router.post("/save", response_model=EmailDraftResponse, status_code=status.HTTP_201_CREATED)
def save_draft(
    payload: EmailDraftSaveRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    founder = (
        db.query(Founder)
        .options(joinedload(Founder.startup))
        .filter(Founder.id == payload.founder_id)
        .first()
    )
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    draft = EmailDraft(
        user_id=current_user.id,
        founder_id=payload.founder_id,
        subject=payload.subject.strip(),
        body=payload.body.strip(),
        tone=payload.tone,
        status=payload.status,
        common_ground=payload.common_ground,
        is_ai_generated=payload.is_ai_generated,
    )
    db.add(draft)
    db.commit()
    db.refresh(draft)

    # Load relationships cleanly
    draft = (
        db.query(EmailDraft)
        .options(joinedload(EmailDraft.founder).joinedload(Founder.startup))
        .filter(EmailDraft.id == draft.id)
        .first()
    )
    return _serialize_draft(draft)


@router.put("/{draft_id}", response_model=EmailDraftResponse)
def update_draft(
    draft_id: int,
    payload: EmailDraftUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    draft = (
        db.query(EmailDraft)
        .options(joinedload(EmailDraft.founder).joinedload(Founder.startup))
        .filter(EmailDraft.id == draft_id, EmailDraft.user_id == current_user.id)
        .first()
    )
    if not draft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Draft not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(draft, key, value)

    db.commit()
    db.refresh(draft)
    return _serialize_draft(draft)


@router.delete("/{draft_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_draft(
    draft_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    draft = (
        db.query(EmailDraft)
        .filter(EmailDraft.id == draft_id, EmailDraft.user_id == current_user.id)
        .first()
    )
    if not draft:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Draft not found")
    db.delete(draft)
    db.commit()


@router.post("/test-send", response_model=TestEmailSendResponse)
def test_send_email(
    payload: TestEmailSendRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Critical assignment safety restriction: NEVER send emails to actual founders
    requested_recipient = payload.recipient_email.lower().strip()
    verified_user_email = current_user.email.lower().strip()
    if requested_recipient != verified_user_email:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail=(
                "Safety restriction: test emails can only be sent to your own verified "
                f"account email ({current_user.email}). Sending to external founder addresses is disabled."
            ),
        )

    if not payload.confirmed:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Confirmation is required before sending a test email.",
        )

    founder = db.query(Founder).filter(Founder.id == payload.founder_id).first()
    if not founder:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")

    draft = None
    if payload.draft_id:
        draft = (
            db.query(EmailDraft)
            .filter(
                EmailDraft.id == payload.draft_id,
                EmailDraft.user_id == current_user.id,
            )
            .first()
        )
        if not draft:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Email draft not found")

    try:
        is_simulated, smtp_result, sent_at = send_safe_test_email(
            recipient_email=current_user.email,
            subject=payload.subject.strip(),
            body=payload.body.strip(),
        )
    except RuntimeError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        ) from exc

    if draft:
        draft.status = "Test sent"

    event = OutreachEvent(
        user_id=current_user.id,
        founder_id=founder.id,
        draft_id=draft.id if draft else None,
        status="Test sent",
        recipient_email=current_user.email,
        subject=payload.subject.strip(),
        body=payload.body.strip(),
        sent_at=sent_at,
        smtp_result=smtp_result,
        is_simulated=is_simulated,
    )
    db.add(event)
    db.commit()
    db.refresh(event)

    return TestEmailSendResponse(
        outreach_event_id=event.id,
        recipient_email=current_user.email,
        subject=event.subject or payload.subject,
        status=event.status,
        is_simulated=is_simulated,
        smtp_result=smtp_result,
        sent_at=sent_at,
    )


@router.post("/verify", response_model=EmailVerificationResponse)
def verify_email(
    payload: EmailVerificationRequest,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    syntax_valid, domain_valid, mx_records, v_status, notes = verify_email_address(
        payload.email, check_mx=payload.check_mx
    )

    if payload.founder_id:
        founder = db.query(Founder).filter(Founder.id == payload.founder_id).first()
        if not founder:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Founder not found")
        founder.public_email = payload.email.lower().strip()
        founder.email_verification_status = v_status
        if payload.source:
            founder.email_source = payload.source

    record = EmailVerification(
        founder_id=payload.founder_id,
        email=payload.email.lower().strip(),
        syntax_valid=syntax_valid,
        domain_valid=domain_valid,
        mx_records=mx_records,
        verification_status=v_status,
        source=payload.source,
        notes=notes,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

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


@router.post("/cost-calculator", response_model=VerificationCostCalcResponse)
def cost_calculator(
    payload: VerificationCostCalcRequest,
    _: User = Depends(get_current_user),
):
    return VerificationCostCalcResponse(
        **calculate_verification_cost(
            founders_count=payload.founders_count,
            discovery_cost_per_contact=payload.discovery_cost_per_contact,
            verification_cost_per_contact=payload.verification_cost_per_contact,
        )
    )

