from datetime import date, datetime
from typing import List, Literal, Optional

from pydantic import BaseModel, Field

OUTREACH_STATUSES = [
    "Draft",
    "Ready for review",
    "Test sent",
    "Replied",
    "Follow-up required",
    "Interested",
    "Not interested",
    "Archived",
]

OutreachStatusType = Literal[
    "Draft",
    "Ready for review",
    "Test sent",
    "Replied",
    "Follow-up required",
    "Interested",
    "Not interested",
    "Archived",
]


class OutreachCreateRequest(BaseModel):
    founder_id: int
    draft_id: Optional[int] = None
    status: OutreachStatusType = "Draft"
    subject: Optional[str] = None
    body: Optional[str] = None
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None


class OutreachUpdateRequest(BaseModel):
    status: Optional[OutreachStatusType] = None
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None


class OutreachEventResponse(BaseModel):
    id: int
    user_id: int
    founder_id: int
    founder_name: str
    founder_designation: str
    startup_id: int
    startup_name: str
    startup_industry: str
    draft_id: Optional[int] = None
    status: str
    recipient_email: Optional[str] = None
    subject: Optional[str] = None
    body: Optional[str] = None
    sent_at: Optional[datetime] = None
    smtp_result: Optional[str] = None
    is_simulated: bool
    follow_up_date: Optional[date] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class OutreachSummaryMetrics(BaseModel):
    total_founders_discovered: int
    saved_founders: int
    emails_drafted: int
    test_emails_sent: int
    replies_recorded: int
    follow_ups_due: int


class DashboardStatsResponse(BaseModel):
    profile_completeness: int
    total_startups: int
    total_founders: int
    total_matches: int
    saved_founders_count: int
    emails_drafted_count: int
    test_emails_sent_count: int
    replies_recorded_count: int
    follow_ups_due_count: int
    top_matches: List[dict]
    recent_activity: List[dict]
    smtp_configured: bool


class UserSettingsUpdate(BaseModel):
    preferred_tone: Optional[Literal["Professional", "Friendly", "Concise"]] = None
    default_daily_goal: Optional[int] = Field(default=None, ge=1, le=50)
    show_demo_banner: Optional[bool] = None


class UserSettingsResponse(BaseModel):
    preferred_tone: str
    default_daily_goal: int
    show_demo_banner: bool
    smtp_configured: bool
    user_email: str
    updated_at: datetime

