from typing import List

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user
from app.models.models import User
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
from app.services.email_service import EmailService

router = APIRouter(prefix="/emails", tags=["Email Studio & Verification"])


def get_email_service(db: Session = Depends(get_db)) -> EmailService:
    return EmailService(db)


@router.post("/generate", response_model=EmailGeneratedResult)
def generate_email(
    payload: EmailGenerateRequest,
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    return service.generate_email(current_user.id, payload)


@router.get("/drafts", response_model=List[EmailDraftResponse])
def list_drafts(
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    return service.list_drafts(current_user.id)


@router.post("/save", response_model=EmailDraftResponse, status_code=status.HTTP_201_CREATED)
def save_draft(
    payload: EmailDraftSaveRequest,
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    return service.save_draft(current_user.id, payload)


@router.put("/{draft_id}", response_model=EmailDraftResponse)
def update_draft(
    draft_id: int,
    payload: EmailDraftUpdateRequest,
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    return service.update_draft(current_user.id, draft_id, payload)


@router.delete("/{draft_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_draft(
    draft_id: int,
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    service.delete_draft(current_user.id, draft_id)


@router.post(
    "/test-send",
    response_model=TestEmailSendResponse,
    dependencies=[Depends(rate_limit(20, 60, "test_email"))],
)
def test_send_email(
    payload: TestEmailSendRequest,
    service: EmailService = Depends(get_email_service),
    current_user: User = Depends(get_current_user),
):
    return service.send_test_email(current_user, payload)


@router.post("/verify", response_model=EmailVerificationResponse)
def verify_email(
    payload: EmailVerificationRequest,
    service: EmailService = Depends(get_email_service),
    _: User = Depends(get_current_user),
):
    return service.verify_email(payload)


@router.post("/cost-calculator", response_model=VerificationCostCalcResponse)
def cost_calculator(
    payload: VerificationCostCalcRequest,
    _: User = Depends(get_current_user),
):
    return EmailService.calculate_cost(payload)
