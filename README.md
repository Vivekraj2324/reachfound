# ReachFound

[![CI](https://github.com/Vivekraj2324/reachfound/actions/workflows/ci.yml/badge.svg)](https://github.com/Vivekraj2324/reachfound/actions/workflows/ci.yml)
[![Python 3.11+](https://img.shields.io/badge/python-3.11+-3776AB?logo=python&logoColor=white)](backend/requirements.txt)
[![React 18 + TypeScript](https://img.shields.io/badge/frontend-React%2018%20%2B%20TS-61DAFB?logo=react&logoColor=black)](frontend/package.json)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

> **Find the right founders. Start meaningful conversations.**

ReachFound is an AI-powered founder outreach workspace designed for students, fresh graduates, and early-career builders in India. Upload a PDF resume, build a structured candidate profile, match against curated Indian startups and founders with transparent 4-signal explainability, draft personalized cold emails grounded strictly in verified facts, safely test-send to your own verified inbox, and track every outreach touchpoint.

---

## Core Capabilities

- **JWT Authentication & Per-User Isolation**: Bcrypt password hashing, HS256 bearer tokens, rate-limited auth endpoints, and strict per-user data ownership across drafts, matches, bookmarks, and outreach events.
- **PDF Resume Parsing (`PyMuPDF`)**: Extracts contact info, education, skills, languages, frameworks, projects, experience, and career goals without fabricating missing details, flagging low-confidence fields for review.
- **Curated Indian Startup Directory (PostgreSQL + CSV Import + Research Review)**:
  - Seeded via `data/sample_startups.csv` (**39 verified Indian startups**, **50 founders**) across AI, SaaS, Developer Tools, Fintech, Healthtech, and E-commerce.
  - Augmented by a controlled CSV research workflow (`data/indian_startups.csv` with **30 startups**, `data/indian_founders.csv` with **42 founders**, summarized in [data/RESEARCH_REPORT.md](data/RESEARCH_REPORT.md)) with duplicate detection and explicit human verification status (`Pending Verification` / `Verified`).
- **Explainable Hybrid Matching Engine**: Combines word TF-IDF, character n-gram TF-IDF, TruncatedSVD LSA, domain concept vectors, and skill alias normalization across Skills (`35%`), Industry & Interests (`25%`), Projects & Experience (`25%`), and Career Goals (`15%`), with graceful missing-section reweighting and optional `sentence-transformers` semantic vectors.
- **AI Email Studio & Responsible Verification**: Drafts concise 80–150 word emails (`Professional`, `Friendly`, `Concise`) anchored to shared skills/projects, runs non-intrusive RFC format + DNS/MX checks (`dnspython`), and includes a per-1,000-founders cost estimator.
- **Safe Test Email Lock**: `/api/emails/test-send` enforces an `HTTP 403` lock blocking any recipient other than the authenticated user's own verified email, with Simulated Demo Mode fallback when SMTP credentials are absent.
- **Outreach CRM & Overview Metrics**: Live PostgreSQL stats, follow-up due tracking, pipeline statuses, and user preferences.

---

## Modular Monolith Architecture

```mermaid
flowchart LR
    FE["React + TypeScript + Vite<br/>Feature Modules (src/features/*)"] -->|HTTPS + JWT| API["FastAPI Routers<br/>(app/api/*)"]
    API --> SVC["Domain & AI Services<br/>(app/services/*)"]
    SVC --> REPO["Repositories<br/>(app/repositories/*)"]
    REPO --> DB[("PostgreSQL 16/18<br/>Alembic Migrations")]
```

```text
reachfound/
├── .github/                  # CI workflow, PR template, issue templates
├── backend/
│   ├── alembic/              # Versioned PostgreSQL migrations
│   ├── app/
│   │   ├── api/              # Thin FastAPI routers (auth, profile, startups, founders, matching, emails, outreach)
│   │   ├── core/             # Config, DB transaction scope, JWT/bcrypt security, centralized exceptions, logging, rate limiting
│   │   ├── models/           # 14 SQLAlchemy ORM tables
│   │   ├── repositories/     # User-scoped data-access layer
│   │   ├── schemas/          # Pydantic v2 DTOs
│   │   └── services/         # Domain orchestration services + parser, matcher, email & research engines
│   ├── tests/                # Unit, architecture-layer, matching-engine, and end-to-end API tests
│   ├── pyproject.toml        # Ruff & Pytest configuration
│   └── requirements.txt
├── data/                     # Seed & researched CSVs, sample resume, CSV_FORMAT.md, RESEARCH_REPORT.md
├── docs/
│   ├── ARCHITECTURE.md       # System & layer diagrams
│   ├── DATABASE.md           # ERD & table constraints
│   ├── API.md                # Endpoint reference & structured error schema
│   └── DECISIONS.md          # Architecture Decision Records (ADRs)
├── frontend/
│   ├── src/
│   │   ├── config/           # Typed runtime environment settings
│   │   ├── features/         # auth, profile, startups, founders, matching, emails, outreach
│   │   ├── components/       # Shared AppLayout & UI primitives
│   │   ├── lib/              # Centralized ApiError HTTP client
│   │   ├── pages/            # Thin route shells
│   │   └── types/            # Shared TypeScript interfaces
│   ├── package.json
│   └── vercel.json
├── METHODOLOGY.md            # Research sources, verification methodology & scaling analysis
├── CONTRIBUTING.md
├── LICENSE
└── render.yaml               # One-click Render backend blueprint
```

---

## Quick Start (Local Development)

### Prerequisites
- Python **3.11+** (tested on Python 3.13)
- Node.js **18+** & npm
- PostgreSQL **15+**

### 1. Configure Environment
```bash
cp .env.example .env
```

### 2. Backend Setup & Migrations
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
- API root: `http://127.0.0.1:8000/api` · Swagger UI: `http://127.0.0.1:8000/docs`

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
- Local URL: `http://localhost:5173`

---

## Quality Checks

```bash
# Backend lint & tests
cd backend
.venv/bin/ruff check app tests
.venv/bin/pytest -v tests

# Frontend lint, tests & production build
cd ../frontend
npm run lint
npm test
npm run build
```

---

## Deployment

- **Backend (Render)**: Deploy `backend/` directly via [render.yaml](render.yaml) (`alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`). Configure `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`, and optional SMTP credentials.
- **Frontend (Vercel)**: Import `frontend/` in Vercel, set `VITE_API_BASE_URL=https://<your-backend>.onrender.com/api`, and deploy (`frontend/vercel.json` handles SPA rewrites).

---

## Documentation

- [Architecture Overview](docs/ARCHITECTURE.md)
- [Database Schema & ERD](docs/DATABASE.md)
- [API Reference](docs/API.md)
- [Architecture Decisions (ADRs)](docs/DECISIONS.md)
- [Assignment Methodology & Cost Analysis](METHODOLOGY.md)
- [Startup Research Report](data/RESEARCH_REPORT.md)
- [Contributing Guide](CONTRIBUTING.md)
