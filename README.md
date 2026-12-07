# ReachFound — AI-Powered Founder Outreach Platform

> **Find the right founders. Start meaningful conversations.**

ReachFound is a full-stack MVP built for students, fresh graduates, and early-career job seekers in India. Upload a PDF resume, extract a structured candidate profile, match against a curated PostgreSQL database of Indian startups and founders using explainable weighted similarity, generate personalized cold emails grounded strictly in verified facts, test-send safely to your own verified inbox, and track outreach progress.

---

## Features

- **JWT Authentication & User Isolation**: Register, log in, log out, bcrypt password hashing, and per-user data isolation.
- **PDF Resume Extraction (`PyMuPDF`)**: Extracts name, contact info, education, university, skills, programming languages, frameworks, projects, experience, certifications, interests, and career goals without inventing missing data. Flags low-confidence fields for review and computes profile completeness.
- **Curated Indian Startup Database (PostgreSQL + CSV Import)**: Seeded with **39 verified Indian startups** and **50 founders** across Artificial Intelligence (6), SaaS (7), Developer Tools (7), Fintech (7), Healthtech (6), and E-commerce (6) ([sample_startups.csv](data/sample_startups.csv), [sample_founders.csv](data/sample_founders.csv)), plus admin CRUD and CSV import.
- **Explainable Hybrid Matching Engine**: Combines word TF-IDF, character n-gram TF-IDF, `TruncatedSVD` LSA, and domain concept vectors across candidate `Resume.extracted_text`, skills (`35%`), industry & interests (`25%`), projects & experience (`25%`), and career goals (`15%`), with graceful missing-field re-weighting, optional `sentence-transformers` hook, filters, and top-10 pagination.
- **Founder Profile Pages**: Startup overview, technologies, verified public source links, email availability/status, 4-signal match breakdown, and quick actions.
- **AI Email Studio**: 80–150 word drafts in `Professional`, `Friendly`, and `Concise` tones using only factual profile and startup data, with optional local Ollama LLM support (`LOCAL_LLM_BASE_URL`).
- **Email Discovery, Verification & Cost Calculator**: RFC syntax + DNS/MX verification (`email-validator` + `dnspython`), 7-step responsible workflow documentation, and cost-per-1,000-founders calculator.
- **Safe Test Email Sending**: SMTP integration (Gmail App Passwords via environment variables) strictly restricted (`HTTP 403`) to the authenticated user's own verified email address, with a clearly labelled Simulated Demo Mode fallback when SMTP is unconfigured.
- **Outreach Tracker & Overview Dashboard**: Live PostgreSQL metrics, status pipeline (`Draft`, `Ready for review`, `Test sent`, `Replied`, `Follow-up required`, `Interested`, `Not interested`, `Archived`), follow-up dates, and auto-saving notes.

---

## Architecture

```text
reachfound/
├── backend/
│   ├── alembic/                 # PostgreSQL schema migrations
│   ├── app/
│   │   ├── api/                 # FastAPI routers (auth, profile, startups, founders, matching, emails, outreach)
│   │   ├── core/                # Config, SQLAlchemy DB engine, JWT & bcrypt security
│   │   ├── models/              # 14 normalized PostgreSQL tables
│   │   ├── schemas/             # Pydantic v2 request/response models
│   │   └── services/            # PyMuPDF parser, CSV importer, hybrid matcher, email generator/verifier/sender
│   ├── tests/
│   │   ├── test_matching_engine.py  # Dedicated scoring algorithm unit tests
│   │   └── test_reachfound.py       # End-to-end API, DB & isolation tests
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── components/          # AppLayout & shadcn/ui components (ScoreRing, AvatarInitials, Skeleton, etc.)
│   │   ├── context/             # AuthContext
│   │   ├── lib/                 # Typed API client & utilities
│   │   ├── pages/               # Landing, Auth, Overview, Profile, Discover, FounderDetail, StartupDB, EmailStudio, Outreach, Settings
│   │   └── types/               # TypeScript domain interfaces
│   ├── package.json
│   └── vercel.json
├── data/
│   ├── sample_startups.csv      # 39 real Indian startups
│   ├── sample_founders.csv      # 50 real founders
│   ├── sample_resume.pdf        # Sample PDF resume for end-to-end testing
│   └── CSV_FORMAT.md            # CSV column specification
├── docs/DATABASE_SCHEMA.md
├── METHODOLOGY.md
├── .env.example
├── requirements.txt
└── render.yaml
```

---

## Local Setup

### Prerequisites
- Python 3.11+ (tested on Python 3.13)
- Node.js 18+ & npm
- PostgreSQL 15+ (tested on PostgreSQL 18)

### 1. Environment Variables
Copy `.env.example` to `.env` at the project root and update values as needed:
```bash
cp .env.example .env
```
Key variables:
- `DATABASE_URL`: PostgreSQL connection string (e.g. `postgresql+psycopg://reachfound:reachfound@localhost:5432/reachfound`)
- `JWT_SECRET_KEY`: Long random secret for signing JWT tokens
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`: Optional Gmail App Password settings. Leave blank to run test-sending in Simulated Demo Mode.
- `LOCAL_LLM_BASE_URL`, `LOCAL_LLM_MODEL`: Optional local Ollama endpoint for email generation.
- `USE_SEMANTIC_MATCHING`: `false` by default; set `true` if `sentence-transformers` is installed.

### 2. Database Setup & Migrations
Create the PostgreSQL role and database, then run Alembic migrations:
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
```

### 3. Running Backend (FastAPI + Swagger)
```bash
cd backend
source .venv/bin/activate
uvicorn app.main:app --reload --port 8000
```
- API base: `http://127.0.0.1:8000/api`
- Swagger docs: `http://127.0.0.1:8000/docs`
- On first startup, ReachFound automatically seeds `data/sample_startups.csv` and `data/sample_founders.csv` if the `startups` table is empty.

### 4. Running Frontend (Vite + React)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` (or the port printed by Vite if `5173` is already in use).

---

## CSV Import
You can import or update startups and founders directly from the **Startup Database -> CSV Import** tab in the UI, or via `POST /api/startups/import`. See [data/CSV_FORMAT.md](data/CSV_FORMAT.md) for required columns and formatting rules.

---

## Testing
Run the full backend unit & integration test suite against PostgreSQL:
```bash
cd backend
.venv/bin/pytest -v
```
Run the frontend TypeScript check and production build:
```bash
cd frontend
npm run build
```

---

## Deployment

### Backend (Render)
1. Provision a PostgreSQL database (Render PostgreSQL or Supabase PostgreSQL).
2. Deploy the `backend/` directory using `render.yaml` (`alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port $PORT`).
3. Set `DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS` (your Vercel URL), and optional SMTP environment variables in Render.

### Frontend (Vercel)
1. Import the `frontend/` directory in Vercel.
2. Set `VITE_API_BASE_URL` to your Render backend URL + `/api` (e.g., `https://reachfound-api.onrender.com/api`).
3. `frontend/vercel.json` handles client-side React Router rewrites.

---

## Known Limitations
- **Test-send only**: Outbound emails are strictly restricted at the backend (`HTTP 403`) to the authenticated user's own email address during this MVP.
- **No fabricated founder emails**: Founders without publicly documented professional email addresses intentionally show `Unavailable` rather than guessed patterns.
- **PDF layout sensitivity**: Scanned image PDFs without embedded selectable text cannot be parsed by PyMuPDF without OCR.
- **MX checks ≠ mailbox verification**: Domain MX lookups verify mail server DNS configuration, not individual inbox existence.
