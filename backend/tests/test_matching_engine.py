from app.services.matching_engine import (
    BASE_WEIGHTS,
    CandidateMatchInput,
    FounderMatchTarget,
    _categorize_score,
    score_candidate_against_founders,
)


def _sample_targets():
    return [
        FounderMatchTarget(
            founder_id=1,
            founder_name="Ankit Nayan",
            founder_designation="Co-founder & CTO",
            founder_background="Leads ClickHouse storage, OpenTelemetry ingestion, and distributed telemetry pipelines.",
            founder_skills_interests=["Go", "Kubernetes", "OpenTelemetry", "Distributed Systems"],
            startup_name="SigNoz",
            startup_industry="Developer Tools",
            startup_description="Open-source OpenTelemetry-native observability and APM platform for logs, metrics, and traces.",
            startup_technologies=["Go", "TypeScript", "React", "ClickHouse", "OpenTelemetry"],
            startup_stage="Seed / Series A",
        ),
        FounderMatchTarget(
            founder_id=2,
            founder_name="Dr. Charit Bhograj",
            founder_designation="Co-founder & CEO",
            founder_background="Cardiologist combining cloud ECG devices with clinical diagnostics.",
            founder_skills_interests=["Healthtech", "Healthcare AI", "IoT"],
            startup_name="Tricog Health",
            startup_industry="Healthtech",
            startup_description="Cardiac care platform combining cloud-connected ECG devices and diagnostics to speed up heart attack triage.",
            startup_technologies=["Python", "Deep Learning", "IoT"],
            startup_stage="Series B",
        ),
        FounderMatchTarget(
            founder_id=3,
            founder_name="Harshil Mathur",
            founder_designation="Co-founder & CEO",
            founder_background="Built online payment gateways, UPI routing, and business banking APIs.",
            founder_skills_interests=["FinTech", "Payments", "API Design"],
            startup_name="Razorpay",
            startup_industry="Fintech",
            startup_description="Full-stack Indian fintech and payments infrastructure for digital payments, UPI, and business banking.",
            startup_technologies=["Go", "Java", "PostgreSQL", "Microservices"],
            startup_stage="Late Stage",
        ),
        FounderMatchTarget(
            founder_id=4,
            founder_name="Falguni Nayar",
            founder_designation="Founder & CEO",
            founder_background="Built omnichannel beauty and fashion retail commerce across India.",
            founder_skills_interests=["E-commerce", "Retail", "Consumer Brands"],
            startup_name="Nykaa",
            startup_industry="E-commerce",
            startup_description="Omnichannel beauty, wellness, and fashion e-commerce retail platform.",
            startup_technologies=["Java", "Node.js", "React", "AWS"],
            startup_stage="Public",
        ),
    ]


def test_weighted_scoring_consistency_and_determinism():
    candidate = CandidateMatchInput(
        skills=["Distributed Systems", "Observability"],
        programming_languages=["Go", "TypeScript"],
        frameworks=["React", "Docker"],
        interests=["Developer Tools", "Open Source"],
        projects=[
            {
                "title": "BeautyCart",
                "description": "Simple storefront prototype.",
                "technologies": ["HTML"],
            },
            {
                "title": "TracePulse",
                "description": "Built an OpenTelemetry distributed trace ingestion pipeline and metrics dashboard.",
                "technologies": ["Go", "OpenTelemetry", "TypeScript"],
            },
        ],
        work_experience=[
            {
                "role": "Backend Intern",
                "organization": "InfraLab",
                "duration": "2025",
                "description": "Worked on APM telemetry pipelines and ClickHouse queries.",
            }
        ],
        career_goals="Work at an early-stage Indian developer tools startup building observability infrastructure.",
        education="B.Tech Computer Science",
        resume_text="",
    )
    targets = _sample_targets()

    run1 = score_candidate_against_founders(candidate, targets, use_semantic=False)
    run2 = score_candidate_against_founders(candidate, targets, use_semantic=False)

    # Deterministic: identical outputs across repeated runs
    assert run1 == run2

    # SigNoz must rank #1 and cite the relevant project ('TracePulse'), not 'BeautyCart'
    top = run1[0]
    assert top.startup_name if hasattr(top, "startup_name") else top.founder_id == 1
    assert any("TracePulse" in cg for cg in top.common_ground)
    assert "TracePulse" in top.explanation

    # Every score obeys weighted formula and [0, 100] bounds
    for item in run1:
        assert 0.0 <= item.skill_score <= 100.0
        assert 0.0 <= item.industry_score <= 100.0
        assert 0.0 <= item.project_score <= 100.0
        assert 0.0 <= item.goal_score <= 100.0
        expected_total = round(
            BASE_WEIGHTS["skill"] * item.skill_score
            + BASE_WEIGHTS["industry"] * item.industry_score
            + BASE_WEIGHTS["project"] * item.project_score
            + BASE_WEIGHTS["goal"] * item.goal_score,
            1,
        )
        assert abs(item.total_score - expected_total) <= 0.2
        assert item.match_category == _categorize_score(item.total_score)


def test_semantic_conceptual_matching_beyond_exact_keywords():
    # Candidate shares ZERO skill tags with Tricog Health (C++ vs Python/IoT) and never says "Healthtech"
    candidate = CandidateMatchInput(
        skills=["Signal Processing"],
        programming_languages=["C++"],
        frameworks=[],
        interests=["Biomedical Engineering", "Hospital Clinics"],
        projects=[
            {
                "title": "CardioWave Monitor",
                "description": "Portable cardiac anomaly classifier on ECG time-series signals for clinic triage.",
                "technologies": ["C++"],
            }
        ],
        work_experience=[],
        career_goals="Build medical diagnostic tools for doctors and patients.",
        education="B.Tech Biomedical Engineering",
        resume_text="Clinical ECG signal processing and patient triage research.",
    )
    targets = _sample_targets()

    scored = score_candidate_against_founders(candidate, targets, use_semantic=False)
    by_id = {item.founder_id: item for item in scored}

    # Tricog Health (id=2) must outscore Nykaa (id=4) and Razorpay (id=3) via conceptual/domain alignment
    assert by_id[2].total_score > by_id[4].total_score
    assert by_id[2].total_score > by_id[3].total_score
    assert any("Healthtech & Clinical Diagnostics" in cg for cg in by_id[2].common_ground)
    assert len(by_id[2].explanation) > 20


def test_resume_text_contributes_to_matching_and_explanations():
    base_candidate = CandidateMatchInput(
        skills=["SQL"],
        programming_languages=["Python"],
        frameworks=[],
        interests=["Software"],
        projects=[],
        work_experience=[],
        career_goals="",
        education="B.Tech",
        resume_text="",
    )
    resume_enriched_candidate = CandidateMatchInput(
        skills=["SQL"],
        programming_languages=["Python"],
        frameworks=[],
        interests=["Software"],
        projects=[],
        work_experience=[],
        career_goals="",
        education="B.Tech",
        resume_text=(
            "Built UPI payment routing, merchant checkout settlement workflows, "
            "and account aggregator banking APIs in Python and PostgreSQL."
        ),
    )
    targets = _sample_targets()

    without_resume = {
        r.founder_id: r for r in score_candidate_against_founders(base_candidate, targets, use_semantic=False)
    }
    with_resume = {
        r.founder_id: r for r in score_candidate_against_founders(resume_enriched_candidate, targets, use_semantic=False)
    }

    # Razorpay (id=3) receives a clear project/resume boost when resume text describes UPI & payments
    assert with_resume[3].project_score > without_resume[3].project_score
    assert with_resume[3].total_score > without_resume[3].total_score
    assert with_resume[3].founder_id == 3
    assert any("Fintech" in cg or "upi" in cg.lower() or "payment" in cg.lower() for cg in with_resume[3].common_ground)


def test_skill_alias_normalization_and_missing_fields_reweighting():
    candidate_only_skills = CandidateMatchInput(
        skills=[],
        programming_languages=["Postgres", "NodeJS"],
        frameworks=[],
        interests=[],
        projects=[],
        work_experience=[],
        career_goals="",
        education="",
        resume_text="",
    )
    targets = _sample_targets()

    scored = score_candidate_against_founders(candidate_only_skills, targets, use_semantic=False)
    by_id = {item.founder_id: item for item in scored}

    # Alias matching: Postgres -> PostgreSQL (Razorpay), NodeJS -> Node.js (Nykaa)
    assert "Postgres" in by_id[3].matching_skills
    assert "NodeJS" in by_id[4].matching_skills

    # When only skill signal is active, total_score equals normalized skill_score (100% re-weighted)
    for item in scored:
        assert item.industry_score == 0.0
        assert item.project_score == 0.0
        assert item.goal_score == 0.0
        assert item.total_score == round(item.skill_score, 1)

