import os
import sys
from pathlib import Path

import pymupdf as fitz
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Ensure backend/ is importable
BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.services.csv_importer import seed_initial_dataset_if_empty  # noqa: E402

TEST_DATABASE_URL = os.getenv(
    "TEST_DATABASE_URL",
    "postgresql+psycopg://reachfound:reachfound@localhost:5432/reachfound",
)

engine = create_engine(TEST_DATABASE_URL, pool_pre_ping=True)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


@pytest.fixture(scope="session", autouse=True)
def setup_database():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    db = TestingSessionLocal()
    try:
        seed_initial_dataset_if_empty(db)
    finally:
        db.close()
    yield


@pytest.fixture()
def db_session():
    db = TestingSessionLocal()
    try:
        yield db
    finally:
        db.close()


@pytest.fixture()
def client(db_session):
    def override_get_db():
        try:
            yield db_session
        finally:
            pass

    app.dependency_overrides[get_db] = override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


def build_sample_resume_pdf(
    name: str = "Aarav Sharma",
    email: str = "aarav.sharma@example.com",
    include_experience: bool = True,
) -> bytes:
    doc = fitz.open()
    page = doc.new_page()
    lines = [
        name,
        f"{email} | +91 9876543210 | Bengaluru, India",
        "",
        "SUMMARY",
        "Final-year computer science student interested in Developer Tools, Artificial Intelligence, and B2B SaaS startups.",
        "",
        "EDUCATION",
        "B.Tech in Computer Science and Engineering, National Institute of Technology Karnataka (2022 - 2026)",
        "",
        "SKILLS",
        "Programming Languages: Python, TypeScript, Go, SQL",
        "Frameworks: React, FastAPI, PostgreSQL, Docker, PyTorch, Tailwind CSS",
        "Core: REST API, Distributed Systems, LLM, Open Source, Microservices",
        "",
        "PROJECTS",
        "TraceFlow | Python, FastAPI, PostgreSQL, Docker",
        "- Built an OpenTelemetry-compatible API trace collector and query dashboard for microservices.",
        "QueryMint | TypeScript, React, GraphQL",
        "- Created a developer-friendly SQL and GraphQL explorer with schema introspection.",
    ]
    if include_experience:
        lines += [
            "",
            "WORK EXPERIENCE",
            "Backend Engineering Intern | CloudPulse Labs | May 2025 - Jul 2025",
            "- Optimized FastAPI ingestion endpoints and PostgreSQL indexing, reducing query latency by 38%.",
        ]
    lines += [
        "",
        "CERTIFICATIONS",
        "AWS Certified Cloud Practitioner",
        "",
        "INTERESTS",
        "Developer Tools, Artificial Intelligence, SaaS, Fintech",
    ]
    y = 50
    for line in lines:
        page.insert_text((50, y), line, fontsize=10.5)
        y += 16
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes
