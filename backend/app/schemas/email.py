from datetime import datetime
from typing import List, Literal, Optional
from pydantic import BaseModel, EmailStr, Field


ToneType = Literal["Professional", "Friendly", "Concise"]

VERIFICATION_STATUSES = [
    "Not checked",
    "Syntax valid",
    "Domain valid",
    "Provider verified",
    "Catch-all",
    "Risky",
    "Invalid",
    "Bounced",
    "Unavailable",
]


class EmailGenerateRequest(BaseModel):
    founder_id: int
    tone: ToneType = "Professional"
    selected_project_title: Optional[str] = None
    custom_note: Optional[str] = Field(default=None, max_length=400)


class EmailGeneratedResult(BaseModel):
    founder_id: int
    founder_name: str
    startup_name: str
    subject: str
    body: str
    word_count: int
    tone: str
    common_ground: List[str] = Field(default_factory=list)
    generation_mode: str


class EmailDraftSaveRequest(BaseModel):
    founder_id: int
    subject: str = Field(..., min_length=3, max_length=500)
    body: str = Field(..., min_length=20, max_length=5000)
    tone: ToneType = "Professional"
    status: str = "Draft"
    common_ground: List[str] = Field(default_factory=list)
    is_ai_generated: bool = True


class EmailDraftUpdateRequest(BaseModel):
    subject: Optional[str] = Field(default=None, min_length=3, max_length=500)
    body: Optional[str] = Field(default=None, min_length=20, max_length=5000)
    tone: Optional[ToneType] = None
    status: Optional[str] = None


class EmailDraftResponse(BaseModel):
    id: int
    user_id: int
    founder_id: int
    founder_name: str
    startup_name: str
    subject: str
    body: str
    tone: str
    status: str
    common_ground: List[str] = Field(default_factory=list)
    is_ai_generated: bool
    created_at: datetime
    updated_at: datetime


class TestEmailSendRequest(BaseModel):
    founder_id: int
    draft_id: Optional[int] = None
    recipient_email: EmailStr
    subject: str = Field(..., min_length=3, max_length=500)
    body: str = Field(..., min_length=20, max_length=5000)
    confirmed: bool = False


class TestEmailSendResponse(BaseModel):
    outreach_event_id: int
    recipient_email: str
    subject: str
    status: str
    is_simulated: bool
    smtp_result: str
    sent_at: datetime


class EmailVerificationRequest(BaseModel):
    email: str = Field(..., min_length=1, max_length=255)
    founder_id: Optional[int] = None
    source: Optional[str] = None
    check_mx: bool = True


class EmailVerificationResponse(BaseModel):
    id: int
    founder_id: Optional[int] = None
    email: str
    syntax_valid: bool
    domain_valid: bool
    mx_records: List[str] = Field(default_factory=list)
    verification_status: str
    source: Optional[str] = None
    checked_at: datetime
    notes: Optional[str] = None


class VerificationCostCalcRequest(BaseModel):
    founders_count: int = Field(..., ge=1, le=1000000)
    discovery_cost_per_contact: float = Field(..., ge=0.0, le=100.0)
    verification_cost_per_contact: float = Field(..., ge=0.0, le=100.0)


class VerificationCostCalcResponse(BaseModel):
    founders_count: int
    discovery_cost_per_contact: float
    verification_cost_per_contact: float
    total_discovery_cost: float
    total_verification_cost: float
    total_cost: float
    cost_per_1000_founders: float

