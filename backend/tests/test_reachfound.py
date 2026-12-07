from pathlib import Path

from conftest import build_sample_resume_pdf


def _register_and_login(client, email: str, full_name: str = "Aarav Sharma", password: str = "StrongPass123!"):
    res = client.post(
        "/api/auth/register",
        json={"email": email, "full_name": full_name, "password": password},
    )
    assert res.status_code == 201, res.text
    data = res.json()
    return data["access_token"], data["user"]


def test_auth_register_login_and_isolation(client):
    token1, user1 = _register_and_login(client, "aarav.test1@example.com", "Aarav One")
    assert user1["email"] == "aarav.test1@example.com"

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"email": "aarav.test1@example.com", "full_name": "Dup", "password": "StrongPass123!"},
    )
    assert dup.status_code == 409

    # Invalid login rejected
    bad_login = client.post(
        "/api/auth/login",
        json={"email": "aarav.test1@example.com", "password": "wrong-password"},
    )
    assert bad_login.status_code == 401

    # Valid login & /me
    login = client.post(
        "/api/auth/login",
        json={"email": "aarav.test1@example.com", "password": "StrongPass123!"},
    )
    assert login.status_code == 200
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token1}"})
    assert me.status_code == 200
    assert me.json()["email"] == "aarav.test1@example.com"

    # Unauthenticated access blocked
    unauth = client.get("/api/profile")
    assert unauth.status_code == 401


def test_resume_extraction_and_profile_editing(client):
    token, _ = _register_and_login(client, "resume.user@example.com", "Aarav Sharma")
    headers = {"Authorization": f"Bearer {token}"}

    # Upload PDF without work experience to confirm missing fields are not invented
    pdf_bytes = build_sample_resume_pdf(
        name="Aarav Sharma",
        email="resume.user@example.com",
        include_experience=False,
    )
    res = client.post(
        "/api/profile/resume",
        headers=headers,
        files={"file": ("sample_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert res.status_code == 200, res.text
    payload = res.json()
    parsed = payload["parsed_profile"]

    assert parsed["full_name"] == "Aarav Sharma"
    assert "Python" in parsed["programming_languages"]
    assert "FastAPI" in parsed["frameworks"]
    assert len(parsed["projects"]) >= 2
    assert parsed["work_experience"] == []
    assert "work_experience" in payload["fields_needing_review"]
    assert parsed["completeness_score"] >= 70

    # Edit profile and verify persistence
    parsed["career_goals"] = "Join an early-stage Indian developer tools or AI startup as a founding backend engineer."
    parsed["fields_needing_review"] = []
    upd = client.put("/api/profile", headers=headers, json=parsed)
    assert upd.status_code == 200
    assert upd.json()["career_goals"].startswith("Join an early-stage")


def test_startup_seed_and_csv_import(client):
    token, _ = _register_and_login(client, "csv.user@example.com")
    headers = {"Authorization": f"Bearer {token}"}

    startups_res = client.get("/api/startups", headers=headers)
    assert startups_res.status_code == 200
    startups = startups_res.json()
    assert len(startups) >= 30

    industries = {s["industry"] for s in startups}
    assert {
        "Artificial Intelligence",
        "SaaS",
        "Fintech",
        "Healthtech",
        "Developer Tools",
        "E-commerce",
    }.issubset(industries)

    # Test CSV import (upsert)
    csv_payload = (
        "startup_code,name,website,industry,headquarters,founded_year,description,technologies,stage,careers_url,hiring_info_verified,source_url,verification_date\n"
        "ST-TEST-999,TestDev India,https://example.in,Developer Tools,Bengaluru,2024,\"Developer observability test startup for CSV verification.\",Python;FastAPI;PostgreSQL,Seed,,false,https://example.in,2026-12-07\n"
    )
    imp = client.post(
        "/api/startups/import?kind=startups",
        headers=headers,
        files={"file": ("test_startups.csv", csv_payload.encode("utf-8"), "text/csv")},
    )
    assert imp.status_code == 200
    assert imp.json()["imported_startups"] == 1

    # Import matching founder via CSV
    founder_csv = (
        "founder_code,startup_code,name,designation,linkedin_url,public_email,email_verification_status,email_source,verification_date,background,skills_interests\n"
        "FND-TEST-999,ST-TEST-999,Rohan TestFounder,Co-founder & CTO,https://linkedin.com/in/rohan-test,,Unavailable,Not publicly listed,2026-12-07,\"Built Python and FastAPI backend tooling.\",Python;FastAPI;Developer Tools\n"
    )
    f_imp = client.post(
        "/api/startups/import?kind=founders",
        headers=headers,
        files={"file": ("test_founders.csv", founder_csv.encode("utf-8"), "text/csv")},
    )
    assert f_imp.status_code == 200
    assert f_imp.json()["imported_founders"] == 1


def test_matching_engine_normalization_and_end_to_end_workflow(client):
    token, user = _register_and_login(client, "e2e.candidate@example.com", "Aarav Sharma")
    headers = {"Authorization": f"Bearer {token}"}

    # 1. Upload full sample resume
    pdf_bytes = build_sample_resume_pdf(
        name="Aarav Sharma",
        email="e2e.candidate@example.com",
        include_experience=True,
    )
    up_res = client.post(
        "/api/profile/resume",
        headers=headers,
        files={"file": ("aarav_resume.pdf", pdf_bytes, "application/pdf")},
    )
    assert up_res.status_code == 200

    # Save sample resume to data/sample_resume.pdf for repository completeness
    sample_pdf_path = Path(__file__).resolve().parents[2] / "data" / "sample_resume.pdf"
    sample_pdf_path.write_bytes(pdf_bytes)

    # 2. Discover founder matches
    disc = client.post("/api/matching/discover", headers=headers, json={"limit": 50})
    assert disc.status_code == 200, disc.text
    matches = disc.json()
    assert matches["total"] >= 45
    assert len(matches["items"]) == 10  # Top 10 displayed on first page

    top_match = matches["items"][0]
    assert 0.0 <= top_match["match_percentage"] <= 100.0
    assert 0.0 <= top_match["skill_score"] <= 100.0
    assert 0.0 <= top_match["industry_score"] <= 100.0
    assert 0.0 <= top_match["project_score"] <= 100.0
    assert 0.0 <= top_match["goal_score"] <= 100.0
    assert len(top_match["explanation"]) > 10

    # Scores should be sorted descending
    scores = [item["match_percentage"] for item in matches["items"]]
    assert scores == sorted(scores, reverse=True)

    # Save founder
    founder_id = top_match["founder_id"]
    save_res = client.post(f"/api/founders/{founder_id}/save", headers=headers)
    assert save_res.status_code == 200
    assert save_res.json()["saved"] is True

    # 3. Generate personalized email in all 3 tones
    for tone in ["Professional", "Friendly", "Concise"]:
        gen = client.post(
            "/api/emails/generate",
            headers=headers,
            json={"founder_id": founder_id, "tone": tone},
        )
        assert gen.status_code == 200
        g_data = gen.json()
        assert 75 <= g_data["word_count"] <= 165
        assert top_match["startup_name"] in g_data["body"]

    # 4. Save & update draft
    gen_prof = client.post(
        "/api/emails/generate",
        headers=headers,
        json={"founder_id": founder_id, "tone": "Professional"},
    ).json()
    draft_res = client.post(
        "/api/emails/save",
        headers=headers,
        json={
            "founder_id": founder_id,
            "subject": gen_prof["subject"],
            "body": gen_prof["body"],
            "tone": "Professional",
            "common_ground": gen_prof["common_ground"],
        },
    )
    assert draft_res.status_code == 201
    draft_id = draft_res.json()["id"]

    # 5. Email validation & cost calculator
    verify_res = client.post(
        "/api/emails/verify",
        headers=headers,
        json={"email": "contact@example.com", "check_mx": False},
    )
    assert verify_res.status_code == 200
    assert verify_res.json()["syntax_valid"] is True
    assert verify_res.json()["verification_status"] == "Syntax valid"

    cost_res = client.post(
        "/api/emails/cost-calculator",
        headers=headers,
        json={
            "founders_count": 1000,
            "discovery_cost_per_contact": 0.03,
            "verification_cost_per_contact": 0.01,
        },
    )
    assert cost_res.status_code == 200
    assert cost_res.json()["cost_per_1000_founders"] == 40.0

    # 6. Test-send MUST block sending to any external address
    blocked = client.post(
        "/api/emails/test-send",
        headers=headers,
        json={
            "founder_id": founder_id,
            "draft_id": draft_id,
            "recipient_email": "founder@startup.in",
            "subject": gen_prof["subject"],
            "body": gen_prof["body"],
            "confirmed": True,
        },
    )
    assert blocked.status_code == 403

    # Test-send MUST require confirmation
    unconfirmed = client.post(
        "/api/emails/test-send",
        headers=headers,
        json={
            "founder_id": founder_id,
            "draft_id": draft_id,
            "recipient_email": user["email"],
            "subject": gen_prof["subject"],
            "body": gen_prof["body"],
            "confirmed": False,
        },
    )
    assert unconfirmed.status_code == 400

    # Test-send to authenticated user's own email succeeds (simulated demo mode when SMTP unconfigured)
    sent = client.post(
        "/api/emails/test-send",
        headers=headers,
        json={
            "founder_id": founder_id,
            "draft_id": draft_id,
            "recipient_email": user["email"],
            "subject": gen_prof["subject"],
            "body": gen_prof["body"],
            "confirmed": True,
        },
    )
    assert sent.status_code == 200, sent.text
    sent_data = sent.json()
    assert sent_data["recipient_email"] == user["email"]
    assert sent_data["status"] == "Test sent"
    assert sent_data["is_simulated"] is True

    # 7. Outreach status update & dashboard stats
    event_id = sent_data["outreach_event_id"]
    upd_outreach = client.put(
        f"/api/outreach/{event_id}",
        headers=headers,
        json={"status": "Replied", "notes": "Positive manual follow-up noted."},
    )
    assert upd_outreach.status_code == 200
    assert upd_outreach.json()["status"] == "Replied"

    stats = client.get("/api/dashboard/stats", headers=headers)
    assert stats.status_code == 200
    s_data = stats.json()
    assert s_data["saved_founders_count"] == 1
    assert s_data["emails_drafted_count"] == 1
    assert s_data["test_emails_sent_count"] == 1
    assert s_data["replies_recorded_count"] == 1


def test_audit_regressions_and_user_isolation(client):
    from app.services.resume_parser import parse_resume_text

    # 1. Resume parser should not false-match 'C' in C.S.E. or 'R' in R&D
    parsed, _, _ = parse_resume_text(
        "Priya Nair\npriya@example.com\nEDUCATION\nB.Tech in C.S.E., R&D Wing, IIT Madras\nSKILLS\nPython, TypeScript"
    )
    assert "C" not in parsed["programming_languages"]
    assert "R" not in parsed["programming_languages"]
    assert "Python" in parsed["programming_languages"]

    # 2. Register two users and verify strict data isolation + date filters + deletes + invalid email verify
    tok1, user1 = _register_and_login(client, "audit.u1@example.com", "Audit User One")
    tok2, _ = _register_and_login(client, "audit.u2@example.com", "Audit User Two")
    h1 = {"Authorization": f"Bearer {tok1}"}
    h2 = {"Authorization": f"Bearer {tok2}"}

    # Verify invalid email syntax returns structured Invalid result instead of 422
    bad_v = client.post(
        "/api/emails/verify",
        headers=h1,
        json={"email": "not-an-email", "check_mx": False},
    )
    assert bad_v.status_code == 200, bad_v.text
    assert bad_v.json()["syntax_valid"] is False
    assert bad_v.json()["verification_status"] == "Invalid"

    # Create draft & outreach event for User 1
    founders = client.get("/api/founders", headers=h1).json()
    fid = founders[0]["id"]
    draft = client.post(
        "/api/emails/save",
        headers=h1,
        json={
            "founder_id": fid,
            "subject": "Connecting on your product",
            "body": "Hello there, reaching out with genuine interest in your startup engineering work.",
            "tone": "Professional",
        },
    ).json()

    ev = client.post(
        "/api/outreach",
        headers=h1,
        json={"founder_id": fid, "draft_id": draft["id"], "status": "Ready for review"},
    ).json()

    # Date filter query against PostgreSQL DateTime(timezone=True)
    filtered = client.get(
        "/api/outreach?date_from=2025-01-01&date_to=2030-12-31",
        headers=h1,
    )
    assert filtered.status_code == 200, filtered.text
    assert any(item["id"] == ev["id"] for item in filtered.json())

    # User 2 cannot edit or delete User 1's draft or outreach event
    assert client.put(f"/api/emails/{draft['id']}", headers=h2, json={"subject": "Hijack"}).status_code == 404
    assert client.delete(f"/api/emails/{draft['id']}", headers=h2).status_code == 404
    assert client.put(f"/api/outreach/{ev['id']}", headers=h2, json={"status": "Archived"}).status_code == 404
    assert client.delete(f"/api/outreach/{ev['id']}", headers=h2).status_code == 404

    # User 1 can delete their own outreach event and draft
    assert client.delete(f"/api/outreach/{ev['id']}", headers=h1).status_code == 204
    assert client.delete(f"/api/emails/{draft['id']}", headers=h1).status_code == 204


def test_research_csv_validation_review_and_controlled_import(client):
    tok, _ = _register_and_login(client, "research.review@example.com", "Research Reviewer")
    headers = {"Authorization": f"Bearer {tok}"}

    # 1. Preview workspace research CSVs WITHOUT modifying PostgreSQL
    before_count = len(client.get("/api/startups", headers=headers).json())
    prev = client.post("/api/startups/research/preview?use_workspace_csvs=true", headers=headers)
    assert prev.status_code == 200, prev.text
    p_data = prev.json()
    assert p_data["validation_errors"] == []
    assert p_data["report"]["total_startups"] == 30
    assert p_data["report"]["total_founders"] >= 40
    assert p_data["report"]["pending_startups"] >= 2
    assert p_data["report"]["public_emails_found"] >= 1

    # Confirm preview did NOT auto-insert records into DB
    after_preview_count = len(client.get("/api/startups", headers=headers).json())
    assert after_preview_count == before_count

    # 2. Controlled import inserts only non-duplicates (e.g. Soket AI Labs, Gnani.ai)
    imp = client.post(
        "/api/startups/research/import",
        headers=headers,
        json={"use_workspace_csvs": True, "include_pending": True},
    )
    assert imp.status_code == 200, imp.text
    imp_data = imp.json()
    assert imp_data["imported_startups"] >= 2
    assert imp_data["skipped_duplicate_startups"] >= 25
    assert imp_data["imported_founders"] >= 3

    # Running import a second time skips all duplicates cleanly
    imp2 = client.post(
        "/api/startups/research/import",
        headers=headers,
        json={"use_workspace_csvs": True, "include_pending": True},
    )
    assert imp2.status_code == 200
    assert imp2.json()["imported_startups"] == 0
    assert imp2.json()["imported_founders"] == 0



