# ReachFound PostgreSQL Database Schema

ReachFound uses 14 normalized PostgreSQL tables managed via SQLAlchemy 2.0 (`backend/app/models/models.py`) and Alembic (`backend/alembic/`).

| Table | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `users` | Registered user accounts and authentication credentials | `email` unique + indexed |
| `candidate_profiles` | Structured editable candidate profile extracted from resume or manual input | `user_id` unique FK -> `users.id` (`CASCADE`) |
| `resumes` | Uploaded PDF resume metadata, extracted raw text, parsed JSON, and confidence scores | `user_id` FK -> `users.id` (`CASCADE`) |
| `startups` | Curated Indian startups directory with verification dates and source URLs | `startup_code` unique, indexes on `industry`, `headquarters`, `name` |
| `startup_sources` | Source provenance records linked to startups | `startup_id` FK -> `startups.id` (`CASCADE`) |
| `founders` | Indian startup founders and decision-makers linked to startups | `founder_code` unique, `startup_id` FK -> `startups.id` (`CASCADE`), index on `email_verification_status` |
| `founder_sources` | Source provenance records linked to founders | `founder_id` FK -> `founders.id` (`CASCADE`) |
| `founder_matches` | Persisted TF-IDF component scores, total score, category, matching skills, and explanation | Unique `(user_id, founder_id)`, index `(user_id, total_score)` |
| `saved_founders` | Bookmarked founders per user | Unique `(user_id, founder_id)` |
| `email_drafts` | Saved and editable cold-email drafts with tone and common ground tags | Index `(user_id, founder_id)` |
| `outreach_campaigns` | Optional campaign grouping for outreach activities | `user_id` FK -> `users.id` (`CASCADE`) |
| `outreach_events` | Outreach tracker records, safe test-send logs, SMTP results, follow-up dates, and notes | Index `(user_id, status)`, FKs to `users`, `founders`, `email_drafts`, `outreach_campaigns` |
| `email_verifications` | Audit log of email syntax and DNS/MX verification checks | Index on `email`, FK -> `founders.id` (`CASCADE`) |
| `user_settings` | Per-user preferences (default tone, daily goal, demo banner visibility) | `user_id` unique FK -> `users.id` (`CASCADE`) |

