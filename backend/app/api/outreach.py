from datetime import date, datetime, time, timezone
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.core.database import get_db
from app.core.security import get_current_user
from app.models.models import (
    CandidateProfile,
    EmailDraft,
    Founder,
    FounderMatch,
    OutreachEvent,
    SavedFounder,
    Startup,
    User,
    UserSettings,
)
from app.schemas.outreach import (
    DashboardStatsResponse,
    OutreachCreateRequest,
    OutreachEventResponse,
    OutreachUpdateRequest,
    UserSettingsResponse,
    UserSettingsUpdate,
)

router = APIRouter(tags=["Outreach & Dashboard"])


def _serialize_outreach(event: OutreachEvent) -> OutreachEventResponse:
    founder = event.founder
    startup = founder.startup
    return OutreachEventResponse(
        id=event.id,
        user_id=event.user_id,
        founder_id=event.founder_id,
        founder_name=founder.name,
        founder_designation=founder.designation,
        startup_id=startup.id,
        startup_name=startup.name,
        startup_industry=startup.industry,
        draft_id=event.draft_id,
        status=event.status,
        recipient_email=event.recipient_email,
        subject=event.subject,
        body=event.body,
        sent_at=event.sent_at,
        smtp_result=event.smtp_result,
        is_simulated=event.is_simulated,
        follow_up_date=event.follow_up_date,
        notes=event.notes,
        created_at=event.created_at,
        updated_at=event.updated_at,
    )


@router.get("/outreach", response_model=List[OutreachEventResponse])
def list_outreach(
    status_filter: Optional[str] = Query(default=None, alias="status"),
    search: Optional[str] = Query(default=None),
    date_from: Optional[date] = Query(default=None),
    date_to: Optional[date] = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    query = (
        db.query(OutreachEvent)
        .join(Founder)
        .join(Startup)
        .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
        .filter(OutreachEvent.user_id == current_user.id)
    )
    if status_filter and status_filter != "All":
        query = query.filter(OutreachEvent.status == status_filter)
    if search:
        pattern = f"%{search.strip()}%"
        query = query.filter(
            Founder.name.ilike(pattern)
            | Startup.name.ilike(pattern)
            | OutreachEvent.subject.ilike(pattern)
            | OutreachEvent.notes.ilike(pattern)
        )
    if date_from:
        start_dt = datetime.combine(date_from, time.min, tzinfo=timezone.utc)
        query = query.filter(OutreachEvent.created_at >= start_dt)
    if date_to:
        end_dt = datetime.combine(date_to, time.max, tzinfo=timezone.utc)
        query = query.filter(OutreachEvent.created_at <= end_dt)

    events = query.order_by(OutreachEvent.updated_at.desc()).all()
    return [_serialize_outreach(e) for e in events]


@router.post("/outreach", response_model=OutreachEventResponse, status_code=status.HTTP_201_CREATED)
def create_outreach(
    payload: OutreachCreateRequest,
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
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Draft not found")

    event = OutreachEvent(
        user_id=current_user.id,
        founder_id=payload.founder_id,
        draft_id=payload.draft_id,
        status=payload.status,
        subject=payload.subject,
        body=payload.body,
        follow_up_date=payload.follow_up_date,
        notes=payload.notes,
    )
    db.add(event)
    db.commit()

    event = (
        db.query(OutreachEvent)
        .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
        .filter(OutreachEvent.id == event.id)
        .first()
    )
    return _serialize_outreach(event)


@router.put("/outreach/{outreach_id}", response_model=OutreachEventResponse)
def update_outreach(
    outreach_id: int,
    payload: OutreachUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = (
        db.query(OutreachEvent)
        .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
        .filter(
            OutreachEvent.id == outreach_id,
            OutreachEvent.user_id == current_user.id,
        )
        .first()
    )
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Outreach record not found")

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(event, key, value)

    db.commit()
    db.refresh(event)
    return _serialize_outreach(event)


@router.delete("/outreach/{outreach_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_outreach(
    outreach_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    event = (
        db.query(OutreachEvent)
        .filter(
            OutreachEvent.id == outreach_id,
            OutreachEvent.user_id == current_user.id,
        )
        .first()
    )
    if not event:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Outreach record not found")
    db.delete(event)
    db.commit()


@router.get("/dashboard/stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    settings = get_settings()
    profile = (
        db.query(CandidateProfile)
        .filter(CandidateProfile.user_id == current_user.id)
        .first()
    )
    completeness = profile.completeness_score if profile else 0

    total_startups = db.query(Startup).count()
    total_founders = db.query(Founder).count()
    total_matches = (
        db.query(FounderMatch).filter(FounderMatch.user_id == current_user.id).count()
    )
    saved_count = (
        db.query(SavedFounder).filter(SavedFounder.user_id == current_user.id).count()
    )
    drafts_count = (
        db.query(EmailDraft).filter(EmailDraft.user_id == current_user.id).count()
    )

    events = (
        db.query(OutreachEvent)
        .options(joinedload(OutreachEvent.founder).joinedload(Founder.startup))
        .filter(OutreachEvent.user_id == current_user.id)
        .order_by(OutreachEvent.updated_at.desc())
        .all()
    )

    test_sent_count = sum(1 for e in events if e.sent_at is not None or e.status == "Test sent")
    replies_count = sum(1 for e in events if e.status in {"Replied", "Interested"})
    follow_ups_due = sum(
        1
        for e in events
        if e.status == "Follow-up required"
        or (e.follow_up_date is not None and e.follow_up_date <= date.today() and e.status not in {"Archived", "Not interested"})
    )

    top_match_rows = (
        db.query(FounderMatch)
        .options(joinedload(FounderMatch.founder).joinedload(Founder.startup))
        .filter(FounderMatch.user_id == current_user.id)
        .order_by(FounderMatch.total_score.desc())
        .limit(5)
        .all()
    )
    top_matches = [
        {
            "founder_id": m.founder.id,
            "founder_name": m.founder.name,
            "founder_designation": m.founder.designation,
            "startup_name": m.founder.startup.name,
            "industry": m.founder.startup.industry,
            "match_percentage": m.total_score,
            "match_category": m.match_category,
            "matching_skills": m.matching_skills or [],
        }
        for m in top_match_rows
    ]

    recent_activity = [
        {
            "id": e.id,
            "founder_id": e.founder_id,
            "founder_name": e.founder.name,
            "startup_name": e.founder.startup.name,
            "status": e.status,
            "is_simulated": e.is_simulated,
            "updated_at": e.updated_at.isoformat(),
        }
        for e in events[:6]
    ]

    return DashboardStatsResponse(
        profile_completeness=completeness,
        total_startups=total_startups,
        total_founders=total_founders,
        total_matches=total_matches,
        saved_founders_count=saved_count,
        emails_drafted_count=drafts_count,
        test_emails_sent_count=test_sent_count,
        replies_recorded_count=replies_count,
        follow_ups_due_count=follow_ups_due,
        top_matches=top_matches,
        recent_activity=recent_activity,
        smtp_configured=settings.smtp_configured,
    )


@router.get("/settings", response_model=UserSettingsResponse)
def get_user_settings(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_settings = get_settings()
    row = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    if not row:
        row = UserSettings(user_id=current_user.id)
        db.add(row)
        db.commit()
        db.refresh(row)

    return UserSettingsResponse(
        preferred_tone=row.preferred_tone,
        default_daily_goal=row.default_daily_goal,
        show_demo_banner=row.show_demo_banner,
        smtp_configured=app_settings.smtp_configured,
        user_email=current_user.email,
        updated_at=row.updated_at,
    )


@router.put("/settings", response_model=UserSettingsResponse)
def update_user_settings(
    payload: UserSettingsUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    app_settings = get_settings()
    row = db.query(UserSettings).filter(UserSettings.user_id == current_user.id).first()
    if not row:
        row = UserSettings(user_id=current_user.id)
        db.add(row)

    for key, value in payload.model_dump(exclude_unset=True).items():
        setattr(row, key, value)

    db.commit()
    db.refresh(row)

    return UserSettingsResponse(
        preferred_tone=row.preferred_tone,
        default_daily_goal=row.default_daily_goal,
        show_demo_banner=row.show_demo_banner,
        smtp_configured=app_settings.smtp_configured,
        user_email=current_user.email,
        updated_at=row.updated_at,
    )

