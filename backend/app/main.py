from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import auth, emails, founders, matching, outreach, profile, startups
from app.core.config import get_settings
from app.core.database import Base, SessionLocal, engine
from app.services.csv_importer import seed_initial_dataset_if_empty


@asynccontextmanager
async def lifespan(_: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_initial_dataset_if_empty(db)
    finally:
        db.close()
    yield


settings = get_settings()

app = FastAPI(
    title="ReachFound API",
    description=(
        "AI-Powered Founder Outreach Platform for Indian startups. "
        "Includes resume extraction, curated Indian startup database, TF-IDF matching, "
        "Email Studio, safe test-email sending, and outreach tracking."
    ),
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix=settings.API_PREFIX)
app.include_router(profile.router, prefix=settings.API_PREFIX)
app.include_router(startups.router, prefix=settings.API_PREFIX)
app.include_router(founders.router, prefix=settings.API_PREFIX)
app.include_router(matching.router, prefix=settings.API_PREFIX)
app.include_router(emails.router, prefix=settings.API_PREFIX)
app.include_router(outreach.router, prefix=settings.API_PREFIX)


@app.get("/health", tags=["System"])
def health_check():
    return {"status": "ok", "service": settings.APP_NAME}

