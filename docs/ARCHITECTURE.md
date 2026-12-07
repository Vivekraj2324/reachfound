# ReachFound Architecture

ReachFound is structured as a **Modular Monolith following Clean Architecture** principles so each business domain remains cohesive, testable, and independent of HTTP transport or UI framework details.

## High-Level System Architecture

```mermaid
flowchart LR
    UI["React + TypeScript + Vite<br/>Feature Modules (`src/features/*`)"] -->|HTTPS JSON + JWT| API["FastAPI Presentation Layer<br/>Thin Routers (`app/api/*`)"]
    API -->|Dependency Injection| SVC["Service Layer (`app/services/*`)<br/>Domain Orchestration & AI Logic"]
    SVC -->|User-Scoped Queries| REPO["Repository Layer (`app/repositories/*`)"]
    REPO -->|SQLAlchemy ORM| DB[("PostgreSQL Database<br/>Alembic Managed")]
    SVC -->|SMTP TLS / Simulated| SMTP["Safe Test Mailer"]
    SVC -->|DNS MX Lookup| DNS["Domain Mail Check (`dnspython`)"]
```

## Backend Layering (`backend/app/`)

Dependencies flow strictly inward: `api/` -> `services/` -> `repositories/` -> `models/`.

1. **Core (`core/`)**
   - `config.py`: Pydantic settings loaded from environment variables.
   - `database.py`: SQLAlchemy engine, `SessionLocal`, `get_db`, and atomic `transaction_scope`.
   - `security.py`: `bcrypt` password hashing, `PyJWT` HS256 token issuance/verification, and `get_current_user`.
   - `exceptions.py`: Typed domain exceptions (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`, `PayloadTooLargeError`, `RateLimitError`, `ExternalServiceError`) mapped globally to structured JSON error responses.
   - `logging.py`: Request correlation (`X-Request-ID` / `ContextVar`) and structured logging.
   - `rate_limit.py`: Sliding-window rate limiter protecting `/api/auth/*` and `/api/emails/test-send`.

2. **Presentation (`api/`)**
   - Thin FastAPI routers (`auth`, `profile`, `startups`, `founders`, `matching`, `emails`, `outreach`) that validate HTTP payloads via Pydantic schemas and delegate to injected service classes.

3. **Business Logic (`services/`)**
   - Domain orchestration services: `AuthService`, `ProfileService`, `StartupService`, `FounderService`, `MatchingService`, `EmailService`, `OutreachService`, `DashboardService`.
   - Specialized domain engines: `resume_parser.py` (PyMuPDF extraction + confidence flagging), `matching_engine.py` (hybrid TF-IDF + alias normalization + optional semantic vectors), `csv_importer.py`, `startup_researcher.py`, `email_generator.py`, `email_verifier.py`, and `email_sender.py`.

4. **Data Access (`repositories/`)**
   - Dedicated SQLAlchemy repositories (`UserRepository`, `ProfileRepository`, `StartupRepository`, `FounderRepository`, `MatchingRepository`, `EmailRepository`, `OutreachRepository`) isolating ORM queries and enforcing user ownership boundaries.

## Frontend Feature Architecture (`frontend/src/`)

- `config/env.ts`: Typed environment configuration.
- `lib/apiClient.ts`: Centralized HTTP transport with JWT attachment, 401 session redirect, and `ApiError` normalization.
- `features/<domain>/`: Self-contained modules for `auth`, `profile`, `startups`, `founders`, `matching`, `emails`, and `outreach` (`api.ts`, `hooks.ts`, `validation.ts`, and domain components).
- `pages/`: Thin route shells composing feature hooks and components without embedding raw fetch logic.
