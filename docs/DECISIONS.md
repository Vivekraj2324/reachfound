# Architecture Decision Records (ADRs)

## ADR-001: Modular Monolith with Unidirectional Layering

- **Context**: The initial MVP placed SQLAlchemy queries, ownership checks, and `HTTPException` responses directly inside FastAPI route modules (`app/api/*.py`), while frontend pages combined API requests, mutations, and 800-1,000+ lines of JSX.
- **Decision**: Organize the backend into `api/` -> `services/` -> `repositories/` -> `models/` plus `core/` (`exceptions`, `logging`, `rate_limit`, `database`, `security`), and organize the frontend into `features/<domain>/` (`api.ts`, `hooks.ts`, `validation.ts`, components) consumed by thin page shells.
- **Trade-offs**: Avoids premature microservice/network overhead while giving clean module boundaries, unit-testable services, and easy extraction path later if matching or verification scales independently.

## ADR-002: Explainable 35/25/25/15 Ranking with Normalized Reweighting

- **Context**: Raw cosine/TF-IDF scores can stay clustered tightly (`0.08` to `0.35`), which is unintuitive to candidates, and candidates without parsed work experience or career goals would be unfairly penalized.
- **Decision**: Compute four interpretable sub-signals (Skills 35%, Industry 25%, Projects 25%, Career Goals 15%), reweight proportionally when optional resume sections are absent, normalize across the startup cohort to a 40-96 scale, and emit explicit human-readable matching skills and common ground bullets. Optionally blend sentence-transformer semantic vectors when enabled.

## ADR-003: Strict Safe Test-Send Lock on `/api/emails/test-send`

- **Context**: An early-career candidate testing outreach automation must never accidentally spam external founders.
- **Decision**: Reject any `/api/emails/test-send` request whose `recipient_email` differs from `current_user.email` with HTTP `403 Forbidden`, require explicit checkbox confirmation (`confirmed: true`), and clearly label Simulated Demo Mode whenever SMTP credentials are absent.

## ADR-004: Provenance-First Research Pipeline (Never Invent Emails)

- **Context**: Blindly guessing `firstname@company.com` or scraping behind login walls produces high bounce rates and legal/ethical risk.
- **Decision**: Keep separate `source_url` / provenance records per startup and founder, mark missing emails as `Unavailable` and unverified research imports as `Pending Verification`, and perform only non-intrusive format + DNS MX readiness checks.
