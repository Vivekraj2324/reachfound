# ReachFound Database Schema

PostgreSQL is the system of record, managed through SQLAlchemy 2.0 ORM models (`backend/app/models/models.py`) and versioned via Alembic migrations (`backend/alembic/versions/`).

## Entity Relationship Diagram

```mermaid
erDiagram
    USERS ||--|| CANDIDATE_PROFILES : owns
    USERS ||--|| USER_SETTINGS : configures
    USERS ||--o{ RESUMES : uploads
    USERS ||--o{ FOUNDER_MATCHES : computes
    USERS ||--o{ SAVED_FOUNDERS : bookmarks
    USERS ||--o{ EMAIL_DRAFTS : writes
    USERS ||--o{ OUTREACH_EVENTS : tracks
    STARTUPS ||--o{ FOUNDERS : has
    STARTUPS ||--o{ STARTUP_SOURCES : cites
    FOUNDERS ||--o{ FOUNDER_SOURCES : cites
    FOUNDERS ||--o{ FOUNDER_MATCHES : ranked_in
    FOUNDERS ||--o{ SAVED_FOUNDERS : bookmarked_by
    FOUNDERS ||--o{ EMAIL_DRAFTS : targeted_in
    FOUNDERS ||--o{ OUTREACH_EVENTS : contacted_in
    FOUNDERS ||--o{ EMAIL_VERIFICATIONS : audited_in
    EMAIL_DRAFTS ||--o{ OUTREACH_EVENTS : attached_to
```

## Core Tables

| Table | Purpose | Key Constraints / Indexes |
| --- | --- | --- |
| `users` | Account identity & auth credentials | `email` unique index |
| `candidate_profiles` | Structured skills, projects, experience, review flags | `user_id` unique FK -> `users.id` (`CASCADE`) |
| `resumes` | Uploaded PDF metadata and raw extracted text | `user_id` indexed FK -> `users.id` (`CASCADE`) |
| `startups` | Indian startup directory records & provenance URL | `startup_code` unique, `industry` index, `verification_status` |
| `startup_sources` | Provenance links & verification timestamps | `startup_id` FK -> `startups.id` (`CASCADE`) |
| `founders` | Founder profiles, LinkedIn URLs, contact status | `founder_code` unique, `startup_id` FK (`CASCADE`) |
| `founder_sources` | Source URLs & verification notes per founder | `founder_id` FK -> `founders.id` (`CASCADE`) |
| `founder_matches` | Explainable 4-component weighted scores | `uq_user_founder_match (user_id, founder_id)` |
| `saved_founders` | Bookmarked founders per user | `uq_user_saved_founder (user_id, founder_id)` |
| `email_drafts` | User-scoped saved introduction drafts | `ix_email_drafts_user_founder (user_id, founder_id)` |
| `outreach_events` | CRM status tracking, safe test-send logs, follow-ups | `ix_outreach_events_user_status (user_id, status)` |
| `email_verifications` | Syntax & DNS MX audit log entries | `email` index, `founder_id` FK |
| `user_settings` | Preferred tone, daily goal, banner toggle | `user_id` unique FK (`CASCADE`) |

## Migration Commands

```bash
cd backend
.venv/bin/alembic current
.venv/bin/alembic upgrade head
```
