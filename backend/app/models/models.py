from datetime import date, datetime, timezone
from typing import Any, List, Optional

from sqlalchemy import (
    JSON,
    Boolean,
    Date,
    DateTime,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(255), nullable=False)
    hashed_password: Mapped[str] = mapped_column(String(255), nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_email_verified: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_admin: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    profile: Mapped[Optional["CandidateProfile"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    resumes: Mapped[List["Resume"]] = relationship(
        back_populates="user", cascade="all, delete-orphan"
    )
    settings: Mapped[Optional["UserSettings"]] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    full_name: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    phone: Mapped[Optional[str]] = mapped_column(String(64), nullable=True)
    education: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    university: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    skills: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    programming_languages: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    frameworks: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    projects: Mapped[List[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    work_experience: Mapped[List[dict[str, Any]]] = mapped_column(JSON, default=list, nullable=False)
    certifications: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    interests: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    career_goals: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    fields_needing_review: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    completeness_score: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="profile")


class Resume(Base):
    __tablename__ = "resumes"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    extracted_text: Mapped[str] = mapped_column(Text, nullable=False)
    parsed_data: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    extraction_confidence: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    user: Mapped["User"] = relationship(back_populates="resumes")


class Startup(Base):
    __tablename__ = "startups"
    __table_args__ = (
        Index("ix_startups_industry", "industry"),
        Index("ix_startups_headquarters", "headquarters"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    startup_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    website: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    industry: Mapped[str] = mapped_column(String(120), nullable=False)
    headquarters: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    founded_year: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    technologies: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    stage: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    careers_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    hiring_info_verified: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    verification_status: Mapped[str] = mapped_column(
        String(64), default="Verified", server_default="Verified", nullable=False
    )
    verification_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    founders: Mapped[List["Founder"]] = relationship(
        back_populates="startup", cascade="all, delete-orphan"
    )
    sources: Mapped[List["StartupSource"]] = relationship(
        back_populates="startup", cascade="all, delete-orphan"
    )


class StartupSource(Base):
    __tablename__ = "startup_sources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    startup_id: Mapped[int] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), nullable=False, index=True
    )
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    verified_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    startup: Mapped["Startup"] = relationship(back_populates="sources")


class Founder(Base):
    __tablename__ = "founders"
    __table_args__ = (
        Index("ix_founders_startup_id", "startup_id"),
        Index("ix_founders_email_status", "email_verification_status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    founder_code: Mapped[str] = mapped_column(String(64), unique=True, nullable=False, index=True)
    startup_id: Mapped[int] = mapped_column(
        ForeignKey("startups.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    designation: Mapped[str] = mapped_column(String(255), nullable=False)
    linkedin_url: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    public_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    email_verification_status: Mapped[str] = mapped_column(
        String(64), default="Not checked", nullable=False
    )
    email_source: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(64), default="Verified", server_default="Verified", nullable=False
    )
    verification_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    background: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    skills_interests: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    startup: Mapped["Startup"] = relationship(back_populates="founders")
    sources: Mapped[List["FounderSource"]] = relationship(
        back_populates="founder", cascade="all, delete-orphan"
    )
    matches: Mapped[List["FounderMatch"]] = relationship(
        back_populates="founder", cascade="all, delete-orphan"
    )
    email_verifications: Mapped[List["EmailVerification"]] = relationship(
        back_populates="founder", cascade="all, delete-orphan"
    )


class FounderSource(Base):
    __tablename__ = "founder_sources"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    founder_id: Mapped[int] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    source_name: Mapped[str] = mapped_column(String(255), nullable=False)
    source_url: Mapped[str] = mapped_column(String(500), nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    verified_at: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    founder: Mapped["Founder"] = relationship(back_populates="sources")


class FounderMatch(Base):
    __tablename__ = "founder_matches"
    __table_args__ = (
        UniqueConstraint("user_id", "founder_id", name="uq_user_founder_match"),
        Index("ix_founder_matches_user_score", "user_id", "total_score"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    founder_id: Mapped[int] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    total_score: Mapped[float] = mapped_column(Float, nullable=False)
    skill_score: Mapped[float] = mapped_column(Float, nullable=False)
    industry_score: Mapped[float] = mapped_column(Float, nullable=False)
    project_score: Mapped[float] = mapped_column(Float, nullable=False)
    goal_score: Mapped[float] = mapped_column(Float, nullable=False)
    match_category: Mapped[str] = mapped_column(String(64), nullable=False)
    matching_skills: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    common_ground: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    explanation: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    founder: Mapped["Founder"] = relationship(back_populates="matches")


class SavedFounder(Base):
    __tablename__ = "saved_founders"
    __table_args__ = (
        UniqueConstraint("user_id", "founder_id", name="uq_user_saved_founder"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    founder_id: Mapped[int] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)

    founder: Mapped["Founder"] = relationship()


class EmailDraft(Base):
    __tablename__ = "email_drafts"
    __table_args__ = (
        Index("ix_email_drafts_user_founder", "user_id", "founder_id"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    founder_id: Mapped[int] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    subject: Mapped[str] = mapped_column(String(500), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    tone: Mapped[str] = mapped_column(String(64), default="Professional", nullable=False)
    status: Mapped[str] = mapped_column(String(64), default="Draft", nullable=False)
    common_ground: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    is_ai_generated: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    founder: Mapped["Founder"] = relationship()


class OutreachCampaign(Base):
    __tablename__ = "outreach_campaigns"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )


class OutreachEvent(Base):
    __tablename__ = "outreach_events"
    __table_args__ = (
        Index("ix_outreach_events_user_status", "user_id", "status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    founder_id: Mapped[int] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=False, index=True
    )
    draft_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("email_drafts.id", ondelete="SET NULL"), nullable=True
    )
    campaign_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("outreach_campaigns.id", ondelete="SET NULL"), nullable=True
    )
    status: Mapped[str] = mapped_column(String(64), default="Draft", nullable=False)
    recipient_email: Mapped[Optional[str]] = mapped_column(String(255), nullable=True)
    subject: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    body: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    sent_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    smtp_result: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_simulated: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    follow_up_date: Mapped[Optional[date]] = mapped_column(Date, nullable=True)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    founder: Mapped["Founder"] = relationship()
    draft: Mapped[Optional["EmailDraft"]] = relationship()


class EmailVerification(Base):
    __tablename__ = "email_verifications"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    founder_id: Mapped[Optional[int]] = mapped_column(
        ForeignKey("founders.id", ondelete="CASCADE"), nullable=True, index=True
    )
    email: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    syntax_valid: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    domain_valid: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    mx_records: Mapped[List[str]] = mapped_column(JSON, default=list, nullable=False)
    verification_status: Mapped[str] = mapped_column(String(64), nullable=False)
    source: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    checked_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow, nullable=False)
    notes: Mapped[Optional[str]] = mapped_column(Text, nullable=True)

    founder: Mapped[Optional["Founder"]] = relationship(back_populates="email_verifications")


class UserSettings(Base):
    __tablename__ = "user_settings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False, index=True
    )
    preferred_tone: Mapped[str] = mapped_column(String(64), default="Professional", nullable=False)
    default_daily_goal: Mapped[int] = mapped_column(Integer, default=5, nullable=False)
    show_demo_banner: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="settings")

