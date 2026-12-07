from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class ProjectItem(BaseModel):
    title: str
    description: str = ""
    technologies: List[str] = Field(default_factory=list)
    url: Optional[str] = None


class ExperienceItem(BaseModel):
    role: str
    organization: str
    duration: str = ""
    description: str = ""


class CandidateProfileUpdate(BaseModel):
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    education: Optional[str] = None
    university: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    programming_languages: List[str] = Field(default_factory=list)
    frameworks: List[str] = Field(default_factory=list)
    projects: List[ProjectItem] = Field(default_factory=list)
    work_experience: List[ExperienceItem] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    career_goals: Optional[str] = None
    fields_needing_review: List[str] = Field(default_factory=list)


class CandidateProfileResponse(BaseModel):
    id: int
    user_id: int
    full_name: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    education: Optional[str] = None
    university: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    programming_languages: List[str] = Field(default_factory=list)
    frameworks: List[str] = Field(default_factory=list)
    projects: List[Dict[str, Any]] = Field(default_factory=list)
    work_experience: List[Dict[str, Any]] = Field(default_factory=list)
    certifications: List[str] = Field(default_factory=list)
    interests: List[str] = Field(default_factory=list)
    career_goals: Optional[str] = None
    fields_needing_review: List[str] = Field(default_factory=list)
    completeness_score: int
    updated_at: datetime

    model_config = {"from_attributes": True}


class ResumeUploadResponse(BaseModel):
    resume_id: int
    filename: str
    file_size: int
    extracted_text_preview: str
    parsed_profile: CandidateProfileResponse
    extraction_confidence: Dict[str, Any]
    fields_needing_review: List[str]

