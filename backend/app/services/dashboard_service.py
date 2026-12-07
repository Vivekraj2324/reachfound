from datetime import date

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.repositories import (
    EmailRepository,
    FounderRepository,
    MatchingRepository,
    OutreachRepository,
    ProfileRepository,
    StartupRepository,
)
from app.schemas.outreach import DashboardStatsResponse


class DashboardService:
    """Aggregates candidate overview metrics across startups, matching, and outreach."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.profiles = ProfileRepository(db)
        self.startups = StartupRepository(db)
        self.founders = FounderRepository(db)
        self.matches = MatchingRepository(db)
        self.emails = EmailRepository(db)
        self.outreach = OutreachRepository(db)

    def get_stats(self, user_id: int) -> DashboardStatsResponse:
        settings = get_settings()
        profile = self.profiles.get_by_user_id(user_id)
        completeness = profile.completeness_score if profile else 0

        events = self.outreach.get_all_for_user(user_id)
        today = date.today()
        test_sent_count = sum(1 for e in events if e.sent_at is not None or e.status == "Test sent")
        replies_count = sum(1 for e in events if e.status in {"Replied", "Interested"})
        follow_ups_due = sum(
            1
            for e in events
            if e.status == "Follow-up required"
            or (
                e.follow_up_date is not None
                and e.follow_up_date <= today
                and e.status not in {"Archived", "Not interested"}
            )
        )

        top_match_rows = self.matches.top_matches_for_user(user_id, limit=5)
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
            total_startups=self.startups.count(),
            total_founders=self.founders.count(),
            total_matches=self.matches.count_for_user(user_id),
            saved_founders_count=self.founders.count_saved_for_user(user_id),
            emails_drafted_count=self.emails.count_drafts_for_user(user_id),
            test_emails_sent_count=test_sent_count,
            replies_recorded_count=replies_count,
            follow_ups_due_count=follow_ups_due,
            top_matches=top_matches,
            recent_activity=recent_activity,
            smtp_configured=settings.smtp_configured,
        )

