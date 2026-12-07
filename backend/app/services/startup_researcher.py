import csv
import io
import re
from datetime import date
from pathlib import Path
from typing import Dict, List, Optional, Tuple

from sqlalchemy.orm import Session, joinedload

from app.models.models import Founder, FounderSource, Startup, StartupSource
from app.schemas.startup import (
    ResearchFounderPreviewRow,
    ResearchImportResponse,
    ResearchPreviewResponse,
    ResearchReportSummary,
    ResearchStartupPreviewRow,
)

STARTUP_REQUIRED_COLS = {
    "startup_name",
    "website",
    "industry",
    "location",
    "description",
    "founded_year",
    "source_url",
    "verification_status",
}

FOUNDER_REQUIRED_COLS = {
    "founder_name",
    "designation",
    "startup_name",
    "linkedin_url",
    "professional_email",
    "email_source",
    "profile_source",
    "verification_status",
    "research_date",
}


def _is_unavailable(val: Optional[str]) -> bool:
    if not val:
        return True
    return val.strip().lower() in {"", "unavailable", "none", "n/a", "null", "blocked"}


def _slug_code(prefix: str, name: str, existing_codes: set[str]) -> str:
    base = re.sub(r"[^A-Z0-9]+", "-", name.upper()).strip("-")[:24] or "ITEM"
    candidate = f"{prefix}-{base}"
    idx = 2
    while candidate in existing_codes:
        candidate = f"{prefix}-{base[:20]}-{idx}"
        idx += 1
    existing_codes.add(candidate)
    return candidate


def _parse_date(val: Optional[str]) -> Optional[date]:
    if _is_unavailable(val):
        return None
    try:
        return date.fromisoformat((val or "").strip())
    except ValueError:
        return None


def get_workspace_research_csv_paths() -> Tuple[Optional[Path], Optional[Path]]:
    candidates = [
        Path(__file__).resolve().parents[3] / "data",
        Path.cwd() / "data",
        Path.cwd().parent / "data",
    ]
    data_dir = next((p for p in candidates if p.exists()), None)
    if not data_dir:
        return None, None
    s_path = data_dir / "indian_startups.csv"
    f_path = data_dir / "indian_founders.csv"
    return (s_path if s_path.exists() else None, f_path if f_path.exists() else None)


def preview_research_csvs(
    db: Session,
    startups_csv_text: str,
    founders_csv_text: str,
) -> ResearchPreviewResponse:
    validation_errors: List[str] = []

    s_reader = csv.DictReader(io.StringIO(startups_csv_text.lstrip("\ufeff")))
    f_reader = csv.DictReader(io.StringIO(founders_csv_text.lstrip("\ufeff")))

    if not s_reader.fieldnames or not STARTUP_REQUIRED_COLS.issubset(set(s_reader.fieldnames)):
        missing = sorted(STARTUP_REQUIRED_COLS - set(s_reader.fieldnames or []))
        validation_errors.append(f"indian_startups.csv missing columns: {', '.join(missing)}")

    if not f_reader.fieldnames or not FOUNDER_REQUIRED_COLS.issubset(set(f_reader.fieldnames)):
        missing = sorted(FOUNDER_REQUIRED_COLS - set(f_reader.fieldnames or []))
        validation_errors.append(f"indian_founders.csv missing columns: {', '.join(missing)}")

    if validation_errors:
        empty_report = ResearchReportSummary(
            total_startups=0,
            total_founders=0,
            verified_startups=0,
            pending_startups=0,
            verified_founders=0,
            pending_founders=0,
            linkedin_profiles_found=0,
            public_emails_found=0,
            duplicate_startups_detected=0,
            duplicate_founders_detected=0,
            missing_info_count=0,
        )
        return ResearchPreviewResponse(
            startups=[],
            founders=[],
            report=empty_report,
            validation_errors=validation_errors,
        )

    existing_startup_names = {
        s.name.strip().lower() for s in db.query(Startup.name).all()
    }
    existing_founder_keys = {
        (f.name.strip().lower(), f.startup.name.strip().lower())
        for f in db.query(Founder).options(joinedload(Founder.startup)).all()
    }

    seen_startups: set[str] = set()
    startup_rows: List[ResearchStartupPreviewRow] = []
    dup_startups = 0

    for idx, row in enumerate(s_reader, start=2):
        name = (row.get("startup_name") or "").strip()
        if not name:
            validation_errors.append(f"indian_startups.csv row {idx}: empty startup_name")
            continue

        norm_name = name.lower()
        is_dup = norm_name in existing_startup_names or norm_name in seen_startups
        if is_dup:
            dup_startups += 1
        seen_startups.add(norm_name)

        website = (row.get("website") or "Unavailable").strip() or "Unavailable"
        industry = (row.get("industry") or "Unavailable").strip() or "Unavailable"
        location = (row.get("location") or "Unavailable").strip() or "Unavailable"
        description = (row.get("description") or "Unavailable").strip() or "Unavailable"
        source_url = (row.get("source_url") or "Unavailable").strip() or "Unavailable"

        founded_year: Optional[int] = None
        fy_raw = (row.get("founded_year") or "").strip()
        if fy_raw and not _is_unavailable(fy_raw):
            try:
                founded_year = int(fy_raw)
            except ValueError:
                validation_errors.append(
                    f"indian_startups.csv row {idx} ({name}): invalid founded_year '{fy_raw}'"
                )

        missing_fields: List[str] = []
        if _is_unavailable(website):
            missing_fields.append("website")
        if _is_unavailable(location):
            missing_fields.append("location")
        if founded_year is None:
            missing_fields.append("founded_year")
        if _is_unavailable(source_url):
            missing_fields.append("source_url")

        raw_status = (row.get("verification_status") or "").strip()
        if missing_fields or raw_status.lower() == "pending verification":
            status = "Pending Verification"
        else:
            status = raw_status or "Verified"

        startup_rows.append(
            ResearchStartupPreviewRow(
                startup_name=name,
                website=website,
                industry=industry,
                location=location,
                description=description,
                founded_year=founded_year,
                source_url=source_url,
                verification_status=status,
                is_duplicate=is_dup,
                missing_fields=missing_fields,
            )
        )

    seen_founders: set[Tuple[str, str]] = set()
    founder_rows: List[ResearchFounderPreviewRow] = []
    dup_founders = 0

    for idx, row in enumerate(f_reader, start=2):
        fname = (row.get("founder_name") or "").strip()
        sname = (row.get("startup_name") or "").strip()
        if not fname or not sname:
            validation_errors.append(
                f"indian_founders.csv row {idx}: missing founder_name or startup_name"
            )
            continue

        key = (fname.lower(), sname.lower())
        is_dup = key in existing_founder_keys or key in seen_founders
        if is_dup:
            dup_founders += 1
        seen_founders.add(key)

        designation = (row.get("designation") or "Founder").strip()
        linkedin_url = (row.get("linkedin_url") or "Unavailable").strip() or "Unavailable"
        professional_email = (row.get("professional_email") or "Unavailable").strip() or "Unavailable"
        email_source = (row.get("email_source") or "Unavailable").strip() or "Unavailable"
        profile_source = (row.get("profile_source") or "Unavailable").strip() or "Unavailable"
        research_dt = _parse_date(row.get("research_date"))

        missing_fields = []
        if _is_unavailable(linkedin_url):
            missing_fields.append("linkedin_url")
        if _is_unavailable(professional_email):
            missing_fields.append("professional_email")
        if _is_unavailable(profile_source):
            missing_fields.append("profile_source")

        raw_status = (row.get("verification_status") or "").strip()
        if missing_fields or raw_status.lower() == "pending verification":
            status = "Pending Verification"
        else:
            status = raw_status or "Verified"

        founder_rows.append(
            ResearchFounderPreviewRow(
                founder_name=fname,
                designation=designation,
                startup_name=sname,
                linkedin_url=linkedin_url,
                professional_email=professional_email,
                email_source=email_source,
                profile_source=profile_source,
                verification_status=status,
                research_date=research_dt,
                is_duplicate=is_dup,
                missing_fields=missing_fields,
            )
        )

    report = _build_report(
        startup_rows=startup_rows,
        founder_rows=founder_rows,
        dup_startups=dup_startups,
        dup_founders=dup_founders,
    )
    return ResearchPreviewResponse(
        startups=startup_rows,
        founders=founder_rows,
        report=report,
        validation_errors=validation_errors,
    )


def _build_report(
    startup_rows: List[ResearchStartupPreviewRow],
    founder_rows: List[ResearchFounderPreviewRow],
    dup_startups: int,
    dup_founders: int,
) -> ResearchReportSummary:
    verified_startups = sum(1 for s in startup_rows if s.verification_status == "Verified")
    pending_startups = sum(1 for s in startup_rows if s.verification_status != "Verified")
    verified_founders = sum(1 for f in founder_rows if f.verification_status == "Verified")
    pending_founders = sum(1 for f in founder_rows if f.verification_status != "Verified")

    linkedin_found = sum(1 for f in founder_rows if not _is_unavailable(f.linkedin_url))
    emails_found = sum(1 for f in founder_rows if not _is_unavailable(f.professional_email))
    missing_info_count = sum(len(s.missing_fields) for s in startup_rows) + sum(
        len(f.missing_fields) for f in founder_rows
    )

    tasks: List[str] = []
    if pending_startups > 0:
        pending_names = [s.startup_name for s in startup_rows if s.verification_status != "Verified"]
        tasks.append(
            f"Manually verify {pending_startups} startup(s) marked Pending Verification ({', '.join(pending_names[:6])}{'...' if len(pending_names) > 6 else ''})."
        )
    missing_li = len(founder_rows) - linkedin_found
    if missing_li > 0:
        tasks.append(
            f"Verify official public LinkedIn profiles for {missing_li} founder(s) whose company About/Team pages did not publish direct profile links."
        )
    missing_em = len(founder_rows) - emails_found
    if missing_em > 0:
        tasks.append(
            f"Review public contact channels for {missing_em} founder(s) with Unavailable personal emails (never guess patterns)."
        )

    return ResearchReportSummary(
        total_startups=len(startup_rows),
        total_founders=len(founder_rows),
        verified_startups=verified_startups,
        pending_startups=pending_startups,
        verified_founders=verified_founders,
        pending_founders=pending_founders,
        linkedin_profiles_found=linkedin_found,
        public_emails_found=emails_found,
        duplicate_startups_detected=dup_startups,
        duplicate_founders_detected=dup_founders,
        missing_info_count=missing_info_count,
        remaining_verification_tasks=tasks,
    )


def import_reviewed_research(
    db: Session,
    startup_rows: List[ResearchStartupPreviewRow],
    founder_rows: List[ResearchFounderPreviewRow],
    include_pending: bool = True,
) -> ResearchImportResponse:
    existing_startups: Dict[str, Startup] = {
        s.name.strip().lower(): s for s in db.query(Startup).all()
    }
    existing_startup_codes = {s.startup_code for s in existing_startups.values()}

    existing_founders = {
        (f.name.strip().lower(), f.startup.name.strip().lower()): f
        for f in db.query(Founder).options(joinedload(Founder.startup)).all()
    }
    existing_founder_codes = {f.founder_code for f in existing_founders.values()}

    imported_startups = 0
    skipped_dup_startups = 0
    imported_founders = 0
    skipped_dup_founders = 0
    pending_records = 0
    errors: List[str] = []

    for s_row in startup_rows:
        if not include_pending and s_row.verification_status != "Verified":
            continue
        key = s_row.startup_name.strip().lower()
        if key in existing_startups:
            skipped_dup_startups += 1
            continue

        code = _slug_code("ST-RES", s_row.startup_name, existing_startup_codes)
        status = s_row.verification_status or "Pending Verification"
        if status != "Verified":
            pending_records += 1

        startup = Startup(
            startup_code=code,
            name=s_row.startup_name.strip(),
            website=None if _is_unavailable(s_row.website) else s_row.website.strip(),
            industry=s_row.industry.strip(),
            headquarters=None if _is_unavailable(s_row.location) else s_row.location.strip(),
            founded_year=s_row.founded_year,
            description=s_row.description.strip(),
            technologies=[],
            source_url=s_row.source_url.strip(),
            verification_status=status,
            verification_date=date.today(),
        )
        db.add(startup)
        db.flush()
        db.add(
            StartupSource(
                startup_id=startup.id,
                source_name="Automated Research Review",
                source_url=s_row.source_url.strip(),
                notes=f"Status: {status}",
                verified_at=date.today(),
            )
        )
        existing_startups[key] = startup
        imported_startups += 1

    for f_row in founder_rows:
        if not include_pending and f_row.verification_status != "Verified":
            continue
        s_key = f_row.startup_name.strip().lower()
        startup = existing_startups.get(s_key)
        if not startup:
            errors.append(
                f"Skipped founder '{f_row.founder_name}': startup '{f_row.startup_name}' not found."
            )
            continue

        f_key = (f_row.founder_name.strip().lower(), s_key)
        if f_key in existing_founders:
            skipped_dup_founders += 1
            continue

        code = _slug_code("FND-RES", f_row.founder_name, existing_founder_codes)
        status = f_row.verification_status or "Pending Verification"
        if status != "Verified":
            pending_records += 1

        email_val = None if _is_unavailable(f_row.professional_email) else f_row.professional_email.strip()
        linkedin_val = None if _is_unavailable(f_row.linkedin_url) else f_row.linkedin_url.strip()
        email_verif_status = "Not checked" if email_val else "Unavailable"

        founder = Founder(
            founder_code=code,
            startup_id=startup.id,
            name=f_row.founder_name.strip(),
            designation=f_row.designation.strip(),
            linkedin_url=linkedin_val,
            public_email=email_val,
            email_verification_status=email_verif_status,
            email_source=f_row.email_source.strip(),
            verification_status=status,
            verification_date=f_row.research_date or date.today(),
            skills_interests=[startup.industry],
        )
        db.add(founder)
        db.flush()
        db.add(
            FounderSource(
                founder_id=founder.id,
                source_name="Public Profile / Company Page",
                source_url=(
                    f_row.profile_source.strip()
                    if not _is_unavailable(f_row.profile_source)
                    else startup.source_url
                ),
                notes=f"Email source: {f_row.email_source.strip()} | Status: {status}",
                verified_at=f_row.research_date or date.today(),
            )
        )
        existing_founders[f_key] = founder
        imported_founders += 1

    db.commit()

    report = _build_report(
        startup_rows=startup_rows,
        founder_rows=founder_rows,
        dup_startups=skipped_dup_startups,
        dup_founders=skipped_dup_founders,
    )
    return ResearchImportResponse(
        imported_startups=imported_startups,
        skipped_duplicate_startups=skipped_dup_startups,
        imported_founders=imported_founders,
        skipped_duplicate_founders=skipped_dup_founders,
        pending_verification_records=pending_records,
        report=report,
        errors=errors,
    )

