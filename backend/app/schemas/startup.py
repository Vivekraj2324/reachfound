from datetime import date, datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class SourceRecordResponse(BaseModel):
    id: int
    source_name: str
    source_url: str
    notes: Optional[str] = None
    verified_at: Optional[date] = None

    model_config = {"from_attributes": True}


class StartupBase(BaseModel):
    startup_code: str = Field(..., min_length=2, max_length=64)
    name: str = Field(..., min_length=1, max_length=255)
    website: Optional[str] = None
    industry: str = Field(..., min_length=2, max_length=120)
    headquarters: Optional[str] = None
    founded_year: Optional[int] = Field(default=None, ge=1990, le=2030)
    description: str = Field(..., min_length=10)
    technologies: List[str] = Field(default_factory=list)
    stage: Optional[str] = None
    careers_url: Optional[str] = None
    hiring_info_verified: bool = False
    source_url: str = Field(..., min_length=5)
    verification_status: str = "Verified"
    verification_date: Optional[date] = None


class StartupCreate(StartupBase):
    pass


class StartupUpdate(BaseModel):
    name: Optional[str] = None
    website: Optional[str] = None
    industry: Optional[str] = None
    headquarters: Optional[str] = None
    founded_year: Optional[int] = Field(default=None, ge=1990, le=2030)
    description: Optional[str] = None
    technologies: Optional[List[str]] = None
    stage: Optional[str] = None
    careers_url: Optional[str] = None
    hiring_info_verified: Optional[bool] = None
    source_url: Optional[str] = None
    verification_status: Optional[str] = None
    verification_date: Optional[date] = None


class StartupResponse(StartupBase):
    id: int
    created_at: datetime
    updated_at: datetime
    founder_count: int = 0
    sources: List[SourceRecordResponse] = Field(default_factory=list)

    model_config = {"from_attributes": True}


class FounderBase(BaseModel):
    founder_code: str = Field(..., min_length=2, max_length=64)
    startup_id: int
    name: str = Field(..., min_length=2, max_length=255)
    designation: str = Field(..., min_length=2, max_length=255)
    linkedin_url: Optional[str] = None
    public_email: Optional[str] = None
    email_verification_status: str = "Not checked"
    email_source: Optional[str] = None
    verification_status: str = "Verified"
    verification_date: Optional[date] = None
    background: Optional[str] = None
    skills_interests: List[str] = Field(default_factory=list)


class FounderCreate(FounderBase):
    pass


class FounderUpdate(BaseModel):
    name: Optional[str] = None
    designation: Optional[str] = None
    linkedin_url: Optional[str] = None
    public_email: Optional[str] = None
    email_verification_status: Optional[str] = None
    email_source: Optional[str] = None
    verification_status: Optional[str] = None
    verification_date: Optional[date] = None
    background: Optional[str] = None
    skills_interests: Optional[List[str]] = None


class FounderResponse(FounderBase):
    id: int
    startup_name: str
    startup_code: str
    startup_website: Optional[str] = None
    startup_industry: str
    startup_headquarters: Optional[str] = None
    startup_description: str
    startup_technologies: List[str] = Field(default_factory=list)
    startup_stage: Optional[str] = None
    startup_careers_url: Optional[str] = None
    startup_hiring_info_verified: bool = False
    startup_source_url: str
    is_saved: bool = False
    sources: List[SourceRecordResponse] = Field(default_factory=list)
    created_at: datetime
    updated_at: datetime

    model_config = {"from_attributes": True}


class CSVImportResponse(BaseModel):
    imported_startups: int = 0
    updated_startups: int = 0
    imported_founders: int = 0
    updated_founders: int = 0
    skipped_rows: int = 0
    errors: List[str] = Field(default_factory=list)


class ResearchStartupPreviewRow(BaseModel):
    startup_name: str
    website: str
    industry: str
    location: str
    description: str
    founded_year: Optional[int] = None
    source_url: str
    verification_status: str
    is_duplicate: bool = False
    missing_fields: List[str] = Field(default_factory=list)


class ResearchFounderPreviewRow(BaseModel):
    founder_name: str
    designation: str
    startup_name: str
    linkedin_url: str
    professional_email: str
    email_source: str
    profile_source: str
    verification_status: str
    research_date: Optional[date] = None
    is_duplicate: bool = False
    missing_fields: List[str] = Field(default_factory=list)


class ResearchReportSummary(BaseModel):
    total_startups: int
    total_founders: int
    verified_startups: int
    pending_startups: int
    verified_founders: int
    pending_founders: int
    linkedin_profiles_found: int
    public_emails_found: int
    duplicate_startups_detected: int
    duplicate_founders_detected: int
    missing_info_count: int
    remaining_verification_tasks: List[str] = Field(default_factory=list)


class ResearchPreviewResponse(BaseModel):
    startups: List[ResearchStartupPreviewRow]
    founders: List[ResearchFounderPreviewRow]
    report: ResearchReportSummary
    validation_errors: List[str] = Field(default_factory=list)


class ResearchImportRequest(BaseModel):
    use_workspace_csvs: bool = True
    include_pending: bool = True
    startups: Optional[List[ResearchStartupPreviewRow]] = None
    founders: Optional[List[ResearchFounderPreviewRow]] = None


class ResearchImportResponse(BaseModel):
    imported_startups: int
    skipped_duplicate_startups: int
    imported_founders: int
    skipped_duplicate_founders: int
    pending_verification_records: int
    report: ResearchReportSummary
    errors: List[str] = Field(default_factory=list)

