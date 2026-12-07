
## 1. Approach

### Problem Understanding
Students, fresh graduates, and early-career builders in India often struggle to break into high-growth startups through conventional job portals, where applications are filtered out before reaching decision-makers. Conversely, generic mass cold-emailing fails because messages lack genuine common ground, cite unverified claims, or target irrelevant founders.

ReachFound reframes early-career outreach as **structured, high-signal founder networking**:
1. Extract factual candidate capabilities directly from a PDF resume without inventing experience.
2. Curate an independent, source-cited PostgreSQL database of Indian startups and founders.
3. Rank founders transparently using explainable weighted multi-signal similarity.
4. Generate concise (80–150 word) cold outreach drafts grounded exclusively in verified facts.
5. Enforce strict sending safety (test sends restricted solely to the authenticated user's own verified email) and track outreach progression manually.

### Product Decisions
- **Not a job portal**: ReachFound never implies a startup is actively hiring unless `hiring_info_verified` is explicitly true alongside a verified official careers URL.
- **No hallucination by design**: Both resume extraction and email generation avoid inventing missing skills, achievements, or founder background. Missing or low-confidence resume fields are flagged in `fields_needing_review` for explicit user review.
- **Zero mandatory paid APIs**: PDF extraction, hybrid TF-IDF/LSA/concept matching, DNS/MX checks, and deterministic fact-grounded email generation run completely locally without requiring paid third-party API keys.

---

## 2. Data sourcing

### Startup Database Sourcing (Implemented)
ReachFound maintains an independent PostgreSQL database rather than depending on live external startup discovery APIs at runtime. The seed dataset ([sample_startups.csv](data/sample_startups.csv) and [sample_founders.csv](data/sample_founders.csv)) contains **39 real Indian startups** and **50 founders** across six sectors:
- Artificial Intelligence: 6 startups
- SaaS: 7 startups
- Developer Tools: 7 startups
- Fintech: 7 startups
- Healthtech: 6 startups
- E-commerce: 6 startups

Every startup record includes a verified `source_url`, `verification_date`, headquarters, founded year, stage, technologies, and normalized provenance rows in `startup_sources` and `founder_sources`. Full CSV schema rules are documented in [CSV_FORMAT.md](data/CSV_FORMAT.md).

### Founder Research & Ingestion Process (Implemented)
1. Publicly documented founders, designations, headquarters, founding years, and technology stacks are verified against official company websites and public directories (such as Y Combinator directory, Startup India, Inc42, YourStory, and official careers/about pages).
2. Records are keyed by stable `startup_code` and `founder_code` identifiers and ingested via the CSV upsert pipeline (`POST /api/startups/import`) or managed through the Startup Database UI.
3. All 50 seed founder records intentionally leave `public_email` empty with `email_verification_status = "Unavailable"` and an explanatory `email_source` note because personal founder emails are not publicly listed on those official company pages—adhering strictly to the anti-fabrication policy.

---

## 3. Email-finding method

### Responsible Discovery & Verification Workflow (Implemented)
ReachFound documents and enforces a 7-step ethical email research workflow in its Email Studio Verification module (`POST /api/emails/verify`):
1. Check official company contact, press, and team pages.
2. Check publicly available founder profiles and personal contact pages.
3. Check reputable public business and startup directories.
4. Use permitted email discovery services only where explicitly authorized.
5. Verify email syntax (RFC validation via `email-validator`) and domain DNS/MX records (`dnspython`).
6. Optionally pair with reputable provider verification services where permitted.
7. **Strict truthfulness rule**: Never mark guessed email patterns as verified and never claim individual mailbox deliverability based solely on syntax or MX checks.

### Verification Status Taxonomy (Implemented)
`Not checked`, `Syntax valid`, `Domain valid`, `Provider verified`, `Catch-all`, `Risky`, `Invalid`, `Bounced`, and `Unavailable`.

### Safe Test Sending Restriction (Implemented)
During the MVP, `POST /api/emails/test-send` enforces a server-side check rejecting any recipient address that does not match `current_user.email` with HTTP `403 Forbidden`, and requires explicit `confirmed=True`. When `SMTP_USER` / `SMTP_PASSWORD` are unset, ReachFound runs in clearly labelled Simulated Demo Mode (`is_simulated=True`).

---

## 4. Matching and personalisation

### Hybrid Explainable Matching Algorithm (Implemented)
`backend/app/services/matching_engine.py` evaluates every founder-startup pair against the candidate's saved profile and latest uploaded `Resume.extracted_text` across four weighted components:
- **A. Skill similarity (`35%`)**: Combines word TF-IDF cosine similarity (`ngram_range=(1, 2)`, `sublinear_tf=True`), character n-gram TF-IDF (`char_wb`, `3–5`), canonicalized exact skill overlap (`SKILL_ALIASES` such as `Postgres` -> `PostgreSQL`, `LLMs` -> `LLM`), and domain concept alignment.
- **B. Industry & career interest similarity (`25%`)**: Word + character TF-IDF and `DOMAIN_CONCEPTS` vector cosine similarity comparing candidate `interests` and `career_goals` against startup industry, founder focus, and startup description.
- **C. Project, experience & resume relevance (`25%`)**: Combines word TF-IDF, character TF-IDF, `TruncatedSVD` Latent Semantic Analysis (`random_state=42`), and `DOMAIN_CONCEPTS` similarity across candidate `projects`, `work_experience`, and `Resume.extracted_text` vs. startup description, technologies, and founder background.
- **D. Career goal & company fit (`15%`)**: Word TF-IDF, LSA, and concept similarity comparing candidate `career_goals` and `education` against startup stage, description, and founder designation/background.

### Normalization, Missing Fields & Explainability (Implemented)
- Component scores are normalized onto `[0, 100]` using max-scaling bounded by a `0.35` floor (`val / max(max_val, 0.35) * 100`) so `0.0` remains `0.0` and weak signals are not artificially inflated to `100%`.
- If a candidate section is empty (e.g., no projects or career goals), that signal is excluded and the remaining active weights are re-normalized to sum to `1.0`.
- An optional `USE_SEMANTIC_MATCHING=true` flag enables `sentence-transformers` embeddings when installed, gracefully falling back to the local hybrid engine when absent.
- `_find_best_matching_project`, `_extract_shared_keywords`, and `_build_explanation` produce structured `common_ground` reasons and a human-readable `explanation` for every match without implying hiring unless `hiring_info_verified` is true.

### Email Personalisation Logic (Implemented)
`backend/app/services/email_generator.py` generates 80–150 word drafts in `Professional`, `Friendly`, and `Concise` tones using only verified profile, project, and startup facts. If `LOCAL_LLM_BASE_URL` (e.g., Ollama) is configured and reachable, it is used with strict factual constraints; otherwise, the deterministic fact-grounded generator produces the draft reliably.

---

## 5. Tools and AI used

### Implemented in MVP
- **PyMuPDF (`pymupdf`)**: Local PDF text extraction for uploaded resumes.
- **Scikit-learn (`TfidfVectorizer`, `TruncatedSVD`, `cosine_similarity`)**: Lexical, character n-gram, and LSA semantic similarity scoring.
- **Deterministic Heuristic & Lexicon Resume Parser**: Section splitting, regex contact extraction, single-letter disambiguation (`C`/`R`), and per-field confidence tagging.
- **Domain Concept Vectorizer (`DOMAIN_CONCEPTS`)**: Conceptual bridge across 8 startup domains to prevent brittle keyword-only matching.
- **Deterministic Fact-Grounded Email Engine**: Zero-cost cold-email generator with optional local Ollama LLM hook (`LOCAL_LLM_BASE_URL`) and optional `sentence-transformers` hook (`USE_SEMANTIC_MATCHING`).

---

## 6. Tech stack and architecture

### Implemented Stack
- **Frontend**: React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui-styled Radix primitives (`@radix-ui/react-dialog`, `@radix-ui/react-tabs`, `@radix-ui/react-slot`), Lucide icons, React Router v6, TanStack Query v5.
- **Backend**: Python 3.13, FastAPI, Pydantic v2, SQLAlchemy 2.0, Alembic, PyJWT, bcrypt.
- **Database**: PostgreSQL (14 normalized tables documented in [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md)).
- **Email & Verification**: Python `smtplib` (Gmail App Password TLS), `email-validator`, `dnspython`.
- **Deployment Targets**: Vercel (`frontend/vercel.json`), Render (`render.yaml`), and Supabase PostgreSQL or managed PostgreSQL.

---

## 7. Costs

### MVP Operating Cost (Implemented)
- **AI & Compute**: \$0 mandatory external API spend. Resume parsing, hybrid matching, MX verification, and grounded email generation run locally inside the backend service.
- **Infrastructure (Starter/Free Tiers)**: Vercel Hobby (frontend), Render Free/Starter web service (FastAPI), and Supabase Free tier (PostgreSQL).

### Email Discovery & Verification Cost Modeling (Implemented Calculator)
ReachFound includes an interactive Cost Calculator (`POST /api/emails/cost-calculator`) computing total spend and standardized cost per 1,000 founders from user-supplied per-contact rates:
$$\text{Cost per 1,000} = 1000 \times (\text{Discovery Cost per Contact} + \text{Verification Cost per Contact})$$
ReachFound does not fabricate vendor pricing; users input their chosen provider's rates directly.

---

## 8. Limitations and trade-offs

1. **Deterministic Resume Extraction vs. Layout Diversity**: Scanned image-only PDFs without embedded selectable text cannot be parsed by PyMuPDF without OCR, and multi-column resumes may lower extraction recall. ReachFound mitigates this with per-field review flags and full manual editing.
2. **Local Hybrid Matching vs. Dense Neural Embeddings**: Without `sentence-transformers` enabled, conceptual matching relies on word/char TF-IDF, `TruncatedSVD` LSA, and 8 curated domain concept clusters rather than full transformer embeddings.
3. **Public Email Availability**: All 50 seed founders currently have `Unavailable` personal emails to strictly avoid guessing or fabricating unverified addresses.
4. **Email Verification Scope**: Syntax and DNS/MX checks validate domain mail configuration, not whether a specific individual inbox exists or whether a domain is catch-all.
5. **Test-Send Only Restriction**: Outbound emails to external founders are blocked (`HTTP 403`) at the API layer during this assignment.

---

## 9. Beyond the product (brownie points)

### Implemented Beyond Core Baseline
- **Interactive Verification Cost Calculator** for modeling discovery + verification budgets per 1,000 founders.
- **Full Admin Database CRUD + CSV Upsert Pipeline** with provenance tracking (`startup_sources`, `founder_sources`).
- **Per-Field Extraction Confidence Badges** and drag-and-drop PDF upload.
- **Graceful Signal Re-weighting** in the matching engine when candidate profile sections are incomplete.
- **Dedicated Scoring Algorithm Unit Tests** ([test_matching_engine.py](backend/tests/test_matching_engine.py)) verifying determinism, weighted math, semantic non-keyword matching, and resume-text boosts.

### Proposed Future Scaling Plans (Not Yet Implemented)
- **Precomputed `pgvector` Embeddings**: Store dense startup and candidate embeddings in PostgreSQL (`pgvector`) for sub-50ms hybrid semantic + lexical retrieval at 10,000+ startups.
- **Async Worker Queue**: Offload batch matching and periodic source freshness checks to background workers (e.g., Celery/ARQ).
- **OAuth Gmail Draft Sync**: Create real drafts inside the candidate's own Gmail account for final human review and send.
- **Automated Source Freshness Monitoring**: Scheduled checks flagging broken careers/website URLs for human verification.
