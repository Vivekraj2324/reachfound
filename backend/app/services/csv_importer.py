import csv
import io
from datetime import date
from pathlib import Path
from typing import Dict, List, Optional

from sqlalchemy.orm import Session

from app.models.models import Founder, FounderSource, Startup, StartupSource
from app.schemas.startup import CSVImportResponse


def _parse_list(value: Optional[str]) -> List[str]:
    if not value:
        return []
    sep = ";" if ";" in value else ","
    return [item.strip() for item in value.split(sep) if item.strip()]


def _parse_date(value: Optional[str]) -> Optional[date]:
    if not value or not value.strip():
        return None
    try:
        return date.fromisoformat(value.strip())
    except ValueError:
        return None


def _parse_bool(value: Optional[str]) -> bool:
    if not value:
        return False
    return value.strip().lower() in {"true", "1", "yes", "y"}


def import_startups_csv(db: Session, csv_text: str) -> CSVImportResponse:
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    imported = 0
    updated = 0
    skipped = 0
    errors: List[str] = []

    required = {"startup_code", "name", "industry", "description", "source_url"}
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        missing = sorted(required - set(reader.fieldnames or []))
        return CSVImportResponse(errors=[f"Missing required CSV columns: {', '.join(missing)}"])

    for idx, row in enumerate(reader, start=2):
        code = (row.get("startup_code") or "").strip()
        name = (row.get("name") or "").strip()
        industry = (row.get("industry") or "").strip()
        description = (row.get("description") or "").strip()
        source_url = (row.get("source_url") or "").strip()

        if not code or not name or not industry or not description or not source_url:
            skipped += 1
            errors.append(f"Row {idx}: missing required startup fields")
            continue

        founded_year_raw = (row.get("founded_year") or "").strip()
        founded_year: Optional[int] = None
        if founded_year_raw:
            try:
                founded_year = int(founded_year_raw)
            except ValueError:
                errors.append(f"Row {idx}: invalid founded_year '{founded_year_raw}'")

        existing = db.query(Startup).filter(Startup.startup_code == code).first()
        technologies = _parse_list(row.get("technologies"))
        verification_dt = _parse_date(row.get("verification_date"))
        hiring_verified = _parse_bool(row.get("hiring_info_verified"))

        if existing:
            existing.name = name
            existing.website = (row.get("website") or "").strip() or None
            existing.industry = industry
            existing.headquarters = (row.get("headquarters") or "").strip() or None
            existing.founded_year = founded_year
            existing.description = description
            existing.technologies = technologies
            existing.stage = (row.get("stage") or "").strip() or None
            existing.careers_url = (row.get("careers_url") or "").strip() or None
            existing.hiring_info_verified = hiring_verified
            existing.source_url = source_url
            existing.verification_date = verification_dt
            updated += 1
        else:
            startup = Startup(
                startup_code=code,
                name=name,
                website=(row.get("website") or "").strip() or None,
                industry=industry,
                headquarters=(row.get("headquarters") or "").strip() or None,
                founded_year=founded_year,
                description=description,
                technologies=technologies,
                stage=(row.get("stage") or "").strip() or None,
                careers_url=(row.get("careers_url") or "").strip() or None,
                hiring_info_verified=hiring_verified,
                source_url=source_url,
                verification_date=verification_dt,
            )
            db.add(startup)
            db.flush()
            db.add(
                StartupSource(
                    startup_id=startup.id,
                    source_name="Official Website / Public Source",
                    source_url=source_url,
                    verified_at=verification_dt,
                )
            )
            imported += 1

    db.commit()
    return CSVImportResponse(
        imported_startups=imported,
        updated_startups=updated,
        skipped_rows=skipped,
        errors=errors,
    )


def import_founders_csv(db: Session, csv_text: str) -> CSVImportResponse:
    reader = csv.DictReader(io.StringIO(csv_text.lstrip("\ufeff")))
    imported = 0
    updated = 0
    skipped = 0
    errors: List[str] = []

    required = {"founder_code", "startup_code", "name", "designation"}
    if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):
        missing = sorted(required - set(reader.fieldnames or []))
        return CSVImportResponse(errors=[f"Missing required CSV columns: {', '.join(missing)}"])

    startup_map: Dict[str, Startup] = {
        s.startup_code: s for s in db.query(Startup).all()
    }

    for idx, row in enumerate(reader, start=2):
        founder_code = (row.get("founder_code") or "").strip()
        startup_code = (row.get("startup_code") or "").strip()
        name = (row.get("name") or "").strip()
        designation = (row.get("designation") or "").strip()

        if not founder_code or not startup_code or not name or not designation:
            skipped += 1
            errors.append(f"Row {idx}: missing required founder fields")
            continue

        startup = startup_map.get(startup_code)
        if not startup:
            skipped += 1
            errors.append(f"Row {idx}: startup_code '{startup_code}' not found")
            continue

        public_email = (row.get("public_email") or "").strip() or None
        raw_status = (row.get("email_verification_status") or "").strip()
        if not public_email and not raw_status:
            raw_status = "Unavailable"
        elif public_email and not raw_status:
            raw_status = "Not checked"

        email_source = (row.get("email_source") or "").strip() or None
        verification_dt = _parse_date(row.get("verification_date"))
        linkedin_url = (row.get("linkedin_url") or "").strip() or None
        background = (row.get("background") or "").strip() or None
        skills_interests = _parse_list(row.get("skills_interests"))

        existing = db.query(Founder).filter(Founder.founder_code == founder_code).first()
        if existing:
            existing.startup_id = startup.id
            existing.name = name
            existing.designation = designation
            existing.linkedin_url = linkedin_url
            existing.public_email = public_email
            existing.email_verification_status = raw_status
            existing.email_source = email_source
            existing.verification_date = verification_dt
            existing.background = background
            existing.skills_interests = skills_interests
            updated += 1
        else:
            founder = Founder(
                founder_code=founder_code,
                startup_id=startup.id,
                name=name,
                designation=designation,
                linkedin_url=linkedin_url,
                public_email=public_email,
                email_verification_status=raw_status,
                email_source=email_source,
                verification_date=verification_dt,
                background=background,
                skills_interests=skills_interests,
            )
            db.add(founder)
            db.flush()
            if linkedin_url or startup.source_url:
                db.add(
                    FounderSource(
                        founder_id=founder.id,
                        source_name="Public Profile / Company Directory",
                        source_url=linkedin_url or startup.source_url,
                        notes=email_source,
                        verified_at=verification_dt,
                    )
                )
            imported += 1

    db.commit()
    return CSVImportResponse(
        imported_founders=imported,
        updated_founders=updated,
        skipped_rows=skipped,
        errors=errors,
    )


def seed_initial_dataset_if_empty(db: Session) -> None:
    if db.query(Startup).count() > 0:
        return

    candidate_paths = [
        Path(__file__).resolve().parents[3] / "data",
        Path.cwd() / "data",
        Path.cwd().parent / "data",
    ]
    data_dir = next((p for p in candidate_paths if p.exists()), None)
    if not data_dir:
        return

    startups_csv = data_dir / "sample_startups.csv"
    founders_csv = data_dir / "sample_founders.csv"

    if startups_csv.exists():
        import_startups_csv(db, startups_csv.read_text(encoding="utf-8"))
    if founders_csv.exists():
        import_founders_csv(db, founders_csv.read_text(encoding="utf-8"))

