from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class MatchDiscoverRequest(BaseModel):
    limit: int = Field(default=50, ge=1, le=200)
    use_semantic: Optional[bool] = None


class FounderMatchResponse(BaseModel):
    founder_id: int
    founder_code: str
    founder_name: str
    founder_designation: str
    startup_id: int
    startup_name: str
    startup_website: Optional[str] = None
    company_description: str
    industry: str
    headquarters: Optional[str] = None
    stage: Optional[str] = None
    technologies: List[str] = Field(default_factory=list)
    careers_url: Optional[str] = None
    hiring_info_verified: bool = False
    match_percentage: float
    skill_score: float
    industry_score: float
    project_score: float
    goal_score: float
    match_category: str
    matching_skills: List[str] = Field(default_factory=list)
    common_ground: List[str] = Field(default_factory=list)
    explanation: str
    linkedin_url: Optional[str] = None
    public_email: Optional[str] = None
    email_verification_status: str
    email_source: Optional[str] = None
    source_url: str
    is_saved: bool = False
    updated_at: datetime


class MatchListResponse(BaseModel):
    total: int
    page: int
    page_size: int
    items: List[FounderMatchResponse]

