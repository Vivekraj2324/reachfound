from dataclasses import dataclass
from typing import Any, Dict, List, Optional, Sequence, Tuple

import numpy as np
from sklearn.decomposition import TruncatedSVD
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sqlalchemy.orm import Session, joinedload

from app.core.config import get_settings
from app.models.models import CandidateProfile, Founder, FounderMatch, Resume

BASE_WEIGHTS: Dict[str, float] = {
    "skill": 0.35,
    "industry": 0.25,
    "project": 0.25,
    "goal": 0.15,
}

SKILL_ALIASES: Dict[str, str] = {
    "llms": "llm",
    "large language model": "llm",
    "large language models": "llm",
    "nlp": "natural language processing",
    "ml": "machine learning",
    "ai": "artificial intelligence",
    "nodejs": "node.js",
    "reactjs": "react",
    "nextjs": "next.js",
    "postgres": "postgresql",
    "sklearn": "scikit-learn",
    "genai": "generative ai",
    "devtools": "developer tools",
    "k8s": "kubernetes",
    "otel": "opentelemetry",
}

# Conceptual topic clusters to prevent brittle keyword-only matching.
DOMAIN_CONCEPTS: Dict[str, Tuple[str, Tuple[str, ...]]] = {
    "ai_llm": (
        "AI, LLMs & Machine Learning",
        (
            "artificial intelligence", "machine learning", "deep learning", "neural",
            "llm", "language model", "generative", "rag", "transformer", "pytorch",
            "tensorflow", "nlp", "natural language", "computer vision", "speech",
            "inference", "agent", "embedding", "classifier", "model training",
        ),
    ),
    "healthtech": (
        "Healthtech & Clinical Diagnostics",
        (
            "health", "healthtech", "medical", "clinical", "hospital", "patient",
            "diagnosis", "diagnostic", "radiology", "ecg", "cardiac", "cancer",
            "screening", "pharmacy", "doctor", "teleconsultation", "nutrition",
            "biomedical", "triage", "x-ray", "ct scan",
        ),
    ),
    "fintech": (
        "Fintech & Payments Infrastructure",
        (
            "fintech", "payment", "payments", "upi", "banking", "bank", "checkout",
            "billing", "subscription", "credit", "wealth", "mutual fund", "stock",
            "brokerage", "trading", "financial", "ledger", "invoice", "revenue",
            "account aggregator", "settlement", "disbursement",
        ),
    ),
    "devtools": (
        "Developer Tools & Engineering Infra",
        (
            "developer tool", "devtools", "api", "graphql", "rest", "sdk",
            "observability", "telemetry", "opentelemetry", "tracing", "apm",
            "testing", "test automation", "ci/cd", "low-code", "open source",
            "open-source", "debugging", "monitoring", "database", "postgres",
        ),
    ),
    "saas": (
        "B2B SaaS & Enterprise Software",
        (
            "saas", "b2b", "enterprise", "crm", "workflow", "automation",
            "onboarding", "compliance", "soc 2", "iso 27001", "hr", "payroll",
            "analytics", "dashboard", "support", "itsm", "cloud software",
        ),
    ),
    "ecommerce": (
        "E-commerce, Logistics & Marketplaces",
        (
            "e-commerce", "ecommerce", "marketplace", "commerce", "retail",
            "d2c", "merchant", "storefront", "shipping", "logistics", "delivery",
            "quick-commerce", "fulfillment", "grocery", "inventory", "seller",
            "supply chain", "eyewear", "beauty",
        ),
    ),
    "cloud_systems": (
        "Distributed Systems & Cloud Infrastructure",
        (
            "distributed", "microservice", "microservices", "kubernetes", "docker",
            "cloud", "gpu", "mlops", "kafka", "redis", "clickhouse", "scalable",
            "latency", "high-throughput", "backend", "infrastructure", "architecture",
        ),
    ),
    "security": (
        "Security & Compliance",
        (
            "security", "cybersecurity", "compliance", "authentication", "aadhaar",
            "gdpr", "encryption", "audit", "risk", "privacy",
        ),
    ),
}


@dataclass
class CandidateMatchInput:
    skills: List[str]
    programming_languages: List[str]
    frameworks: List[str]
    interests: List[str]
    projects: List[Dict[str, Any]]
    work_experience: List[Dict[str, Any]]
    career_goals: str
    education: str
    resume_text: str = ""


@dataclass
class FounderMatchTarget:
    founder_id: int
    founder_name: str
    founder_designation: str
    founder_background: str
    founder_skills_interests: List[str]
    startup_name: str
    startup_industry: str
    startup_description: str
    startup_technologies: List[str]
    startup_stage: str


@dataclass
class ComputedFounderScore:
    founder_id: int
    total_score: float
    skill_score: float
    industry_score: float
    project_score: float
    goal_score: float
    match_category: str
    matching_skills: List[str]
    common_ground: List[str]
    explanation: str


def _canonical_term(term: str) -> str:
    cleaned = term.strip().lower()
    return SKILL_ALIASES.get(cleaned, cleaned)


def _compute_word_tfidf_sims(query_text: str, doc_texts: List[str]) -> List[float]:
    if not query_text.strip() or not any(d.strip() for d in doc_texts):
        return [0.0] * len(doc_texts)
    corpus = [query_text] + doc_texts
    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1,
        )
        matrix = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten()
        return [float(max(0.0, min(1.0, val))) for val in sims]
    except ValueError:
        return [0.0] * len(doc_texts)


def _compute_char_tfidf_sims(query_text: str, doc_texts: List[str]) -> List[float]:
    """Character n-gram cosine similarity captures morphological variants (e.g. fintech/financial)."""
    if not query_text.strip() or not any(d.strip() for d in doc_texts):
        return [0.0] * len(doc_texts)
    corpus = [query_text] + doc_texts
    try:
        vectorizer = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=(3, 5),
            sublinear_tf=True,
            min_df=1,
        )
        matrix = vectorizer.fit_transform(corpus)
        sims = cosine_similarity(matrix[0:1], matrix[1:]).flatten()
        return [float(max(0.0, min(1.0, val))) for val in sims]
    except ValueError:
        return [0.0] * len(doc_texts)


def _compute_lsa_sims(query_text: str, doc_texts: List[str]) -> List[float]:
    """Deterministic TruncatedSVD latent semantic similarity across the startup corpus."""
    if not query_text.strip() or len(doc_texts) < 3 or not any(d.strip() for d in doc_texts):
        return [0.0] * len(doc_texts)
    corpus = [query_text] + doc_texts
    try:
        vectorizer = TfidfVectorizer(
            stop_words="english",
            ngram_range=(1, 2),
            sublinear_tf=True,
            min_df=1,
        )
        tfidf_matrix = vectorizer.fit_transform(corpus)
        n_docs, n_features = tfidf_matrix.shape
        n_components = min(16, n_docs - 1, n_features - 1)
        if n_components < 2:
            return [0.0] * len(doc_texts)
        svd = TruncatedSVD(n_components=n_components, random_state=42)
        reduced = svd.fit_transform(tfidf_matrix)
        sims = cosine_similarity(reduced[0:1], reduced[1:]).flatten()
        return [float(max(0.0, min(1.0, val))) for val in sims]
    except ValueError:
        return [0.0] * len(doc_texts)


def _concept_vector(text: str) -> Tuple[np.ndarray, List[str]]:
    lowered = text.lower()
    vec = np.zeros(len(DOMAIN_CONCEPTS), dtype=float)
    active_labels: List[str] = []
    for idx, (_, (label, keywords)) in enumerate(DOMAIN_CONCEPTS.items()):
        hits = sum(1 for kw in keywords if kw in lowered)
        if hits > 0:
            vec[idx] = float(min(4, hits))
            active_labels.append(label)
    norm = np.linalg.norm(vec)
    if norm > 0:
        vec = vec / norm
    return vec, active_labels


def _compute_concept_sims(
    query_text: str, doc_texts: List[str]
) -> Tuple[List[float], List[List[str]]]:
    q_vec, q_labels = _concept_vector(query_text)
    if float(np.linalg.norm(q_vec)) == 0.0:
        return [0.0] * len(doc_texts), [[] for _ in doc_texts]

    q_set = set(q_labels)
    sims: List[float] = []
    shared_labels: List[List[str]] = []
    for d_text in doc_texts:
        d_vec, d_labels = _concept_vector(d_text)
        sim = float(max(0.0, min(1.0, float(np.dot(q_vec, d_vec)))))
        sims.append(sim)
        shared_labels.append([lbl for lbl in d_labels if lbl in q_set])
    return sims, shared_labels


def _normalize_component_scores(raw_scores: List[float]) -> List[float]:
    if not raw_scores:
        return []
    max_val = max(raw_scores)
    if max_val <= 0.0:
        return [0.0] * len(raw_scores)
    scale_denom = max(max_val, 0.35)
    return [min(100.0, round((val / scale_denom) * 100.0, 2)) for val in raw_scores]


def _optional_semantic_boost(
    candidate_text: str, founder_texts: List[str], use_semantic: bool
) -> Optional[List[float]]:
    if not use_semantic or not candidate_text.strip():
        return None
    try:
        from sentence_transformers import SentenceTransformer  # type: ignore

        settings = get_settings()
        model = SentenceTransformer(settings.SEMANTIC_MODEL_NAME)
        embeddings = model.encode([candidate_text] + founder_texts, normalize_embeddings=True)
        sims = np.dot(embeddings[1:], embeddings[0])
        return [float(max(0.0, min(1.0, s))) for s in sims]
    except Exception:
        return None


def _categorize_score(score: float) -> str:
    if score >= 75.0:
        return "Strong Match"
    if score >= 50.0:
        return "Good Match"
    if score >= 30.0:
        return "Relevant"
    return "Exploratory"


def _find_best_matching_project(
    projects: Sequence[Dict[str, Any]],
    target_text: str,
) -> Optional[str]:
    if not projects or not target_text.strip():
        return None

    proj_texts: List[str] = []
    proj_titles: List[str] = []
    for proj in projects:
        title = str(proj.get("title", "")).strip()
        desc = str(proj.get("description", "")).strip()
        techs = " ".join(proj.get("technologies", []) or [])
        combined = f"{title} {desc} {techs}".strip()
        if title and combined:
            proj_titles.append(title)
            proj_texts.append(combined)

    if not proj_texts:
        return None

    word_sims = _compute_word_tfidf_sims(target_text, proj_texts)
    concept_sims, _ = _compute_concept_sims(target_text, proj_texts)
    combined_sims = [0.6 * w + 0.4 * c for w, c in zip(word_sims, concept_sims)]

    best_idx = int(np.argmax(combined_sims))
    if combined_sims[best_idx] >= 0.14:
        return proj_titles[best_idx]
    return None


def _extract_shared_keywords(text_a: str, text_b: str, limit: int = 3) -> List[str]:
    if not text_a.strip() or not text_b.strip():
        return []
    try:
        vec = TfidfVectorizer(stop_words="english", ngram_range=(1, 1), min_df=1)
        mat = vec.fit_transform([text_a, text_b]).toarray()
        terms = vec.get_feature_names_out()
        overlap_weights = mat[0] * mat[1]
        ranked_indices = np.argsort(overlap_weights)[::-1]
        results: List[str] = []
        for i in ranked_indices:
            if overlap_weights[i] <= 0.0:
                break
            term = str(terms[i])
            if len(term) >= 3 and not term.isdigit():
                results.append(term)
            if len(results) >= limit:
                break
        return results
    except ValueError:
        return []


def _build_explanation(
    target: FounderMatchTarget,
    matching_skills: List[str],
    industry_aligned: bool,
    matched_project: Optional[str],
    shared_concepts: List[str],
    shared_terms: List[str],
    resume_boosted: bool,
) -> Tuple[List[str], str]:
    common_ground: List[str] = []

    if matching_skills:
        common_ground.append(f"Shared technical skills: {', '.join(matching_skills[:4])}")

    if shared_concepts:
        common_ground.append(f"Domain alignment: {', '.join(shared_concepts[:2])}")

    if matched_project:
        common_ground.append(
            f"Project '{matched_project}' aligns with {target.startup_name}'s product focus"
        )
    elif resume_boosted and shared_terms:
        common_ground.append(
            f"Resume background overlaps on {', '.join(shared_terms[:3])}"
        )

    if industry_aligned:
        common_ground.append(f"Matches your career interest in {target.startup_industry}")

    if not common_ground:
        if shared_terms:
            common_ground.append(
                f"Conceptual overlap around {', '.join(shared_terms[:3])} with {target.startup_name}"
            )
        else:
            common_ground.append(
                f"Relevant {target.startup_industry} founder profile ({target.founder_designation})"
            )

    parts = [f"{target.founder_name} ({target.founder_designation} at {target.startup_name})"]
    if matching_skills:
        parts.append(f"matches your stack in {', '.join(matching_skills[:4])}")
    elif shared_concepts:
        parts.append(f"aligns with your background in {shared_concepts[0]}")
    else:
        parts.append(f"operates in {target.startup_industry}")

    if matched_project:
        parts.append(f"and relates directly to your project '{matched_project}'")
    elif shared_terms:
        parts.append(f"with shared focus around {', '.join(shared_terms[:3])}")
    elif industry_aligned:
        parts.append(f"and fits your stated interest in {target.startup_industry}")

    explanation = " ".join(parts) + "."
    return common_ground[:4], explanation


def score_candidate_against_founders(
    candidate: CandidateMatchInput,
    targets: List[FounderMatchTarget],
    use_semantic: Optional[bool] = None,
) -> List[ComputedFounderScore]:
    if not targets:
        return []

    settings = get_settings()
    semantic_enabled = settings.USE_SEMANTIC_MATCHING if use_semantic is None else use_semantic

    cand_skills_list = list(
        dict.fromkeys(
            (candidate.skills or [])
            + (candidate.programming_languages or [])
            + (candidate.frameworks or [])
        )
    )
    cand_skills_lower = {_canonical_term(s): s for s in cand_skills_list}
    cand_skills_text = " ".join(cand_skills_list)

    cand_interests_list = candidate.interests or []
    cand_interests_text = " ".join(
        part
        for part in [
            " ".join(cand_interests_list),
            candidate.career_goals or "",
        ]
        if part.strip()
    )

    project_chunks: List[str] = []
    for proj in candidate.projects or []:
        title = str(proj.get("title", "")).strip()
        desc = str(proj.get("description", "")).strip()
        techs = " ".join(proj.get("technologies", []) or [])
        project_chunks.append(f"{title} {desc} {techs}".strip())

    exp_chunks: List[str] = []
    for exp in candidate.work_experience or []:
        role = str(exp.get("role", "")).strip()
        org = str(exp.get("organization", "")).strip()
        desc = str(exp.get("description", "")).strip()
        exp_chunks.append(f"{role} {org} {desc}".strip())

    resume_excerpt = (candidate.resume_text or "").strip()[:3000]
    cand_project_text = " ".join(
        part
        for part in [" ".join(project_chunks), " ".join(exp_chunks), resume_excerpt]
        if part.strip()
    )

    cand_goal_text = " ".join(
        part
        for part in [
            candidate.career_goals or "",
            candidate.education or "",
            " ".join(cand_interests_list),
            resume_excerpt[:1000] if not candidate.career_goals else "",
        ]
        if part.strip()
    )

    target_skill_texts: List[str] = []
    target_industry_texts: List[str] = []
    target_project_texts: List[str] = []
    target_goal_texts: List[str] = []
    target_full_texts: List[str] = []

    for t in targets:
        techs = t.startup_technologies or []
        f_skills = t.founder_skills_interests or []
        target_skill_texts.append(" ".join(techs + f_skills + [t.startup_description]))
        target_industry_texts.append(" ".join([t.startup_industry, " ".join(f_skills), t.startup_description]))
        target_project_texts.append(
            " ".join([t.startup_description, " ".join(techs), t.founder_background or "", " ".join(f_skills)])
        )
        target_goal_texts.append(
            " ".join([t.startup_description, t.startup_stage or "", t.founder_designation, t.founder_background or ""])
        )
        target_full_texts.append(
            f"{t.startup_name} {t.startup_industry} {t.startup_description} {' '.join(techs)} {t.founder_designation} {t.founder_background or ''}"
        )

    # Component A: Skills (lexical TF-IDF + char-ngram + exact/canonical overlap + concept)
    tfidf_skill = _compute_word_tfidf_sims(cand_skills_text, target_skill_texts)
    char_skill = _compute_char_tfidf_sims(cand_skills_text, target_skill_texts)
    concept_skill, _ = _compute_concept_sims(cand_skills_text, target_skill_texts)

    raw_skill: List[float] = []
    matching_skills_per_founder: List[List[str]] = []
    for idx, t in enumerate(targets):
        target_terms = list(
            dict.fromkeys((t.startup_technologies or []) + (t.founder_skills_interests or []))
        )
        matched = [
            cand_skills_lower[_canonical_term(term)]
            for term in target_terms
            if _canonical_term(term) in cand_skills_lower
        ]
        matched = list(dict.fromkeys(matched))
        matching_skills_per_founder.append(matched)
        overlap_ratio = (
            len(matched) / max(1, min(len(cand_skills_lower), len(target_terms)))
            if cand_skills_lower and target_terms
            else 0.0
        )
        raw_skill.append(
            0.40 * tfidf_skill[idx]
            + 0.35 * overlap_ratio
            + 0.15 * char_skill[idx]
            + 0.10 * concept_skill[idx]
        )

    # Component B: Industry & Career Interests (word TF-IDF + char TF-IDF + conceptual domain vector)
    word_ind = _compute_word_tfidf_sims(cand_interests_text, target_industry_texts)
    char_ind = _compute_char_tfidf_sims(cand_interests_text, target_industry_texts)
    concept_ind, shared_concepts_ind = _compute_concept_sims(cand_interests_text, target_industry_texts)
    raw_industry = [
        0.40 * w + 0.20 * c + 0.40 * sem
        for w, c, sem in zip(word_ind, char_ind, concept_ind)
    ]

    # Component C: Projects, Experience & Full Resume (word TF-IDF + char TF-IDF + LSA + concept)
    word_proj = _compute_word_tfidf_sims(cand_project_text, target_project_texts)
    char_proj = _compute_char_tfidf_sims(cand_project_text, target_project_texts)
    lsa_proj = _compute_lsa_sims(cand_project_text, target_project_texts)
    concept_proj, shared_concepts_proj = _compute_concept_sims(cand_project_text, target_project_texts)
    raw_project = [
        0.35 * w + 0.15 * c + 0.20 * lsa + 0.30 * sem
        for w, c, lsa, sem in zip(word_proj, char_proj, lsa_proj, concept_proj)
    ]

    # Component D: Career Goals & Startup Stage/Role Fit
    word_goal = _compute_word_tfidf_sims(cand_goal_text, target_goal_texts)
    lsa_goal = _compute_lsa_sims(cand_goal_text, target_goal_texts)
    concept_goal, _ = _compute_concept_sims(cand_goal_text, target_goal_texts)
    raw_goal = [
        0.45 * w + 0.25 * lsa + 0.30 * sem
        for w, lsa, sem in zip(word_goal, lsa_goal, concept_goal)
    ]

    # Optional dense transformer semantic similarity folded cleanly into project & goal components
    cand_full = f"{cand_skills_text} {cand_interests_text} {cand_project_text} {cand_goal_text}".strip()
    semantic_sims = _optional_semantic_boost(cand_full, target_full_texts, semantic_enabled)
    if semantic_sims is not None:
        raw_project = [0.65 * rp + 0.35 * ss for rp, ss in zip(raw_project, semantic_sims)]
        raw_goal = [0.65 * rg + 0.35 * ss for rg, ss in zip(raw_goal, semantic_sims)]

    active_signals = {
        "skill": bool(cand_skills_text.strip()),
        "industry": bool(cand_interests_text.strip()),
        "project": bool(cand_project_text.strip()),
        "goal": bool(cand_goal_text.strip()),
    }
    active_weight_sum = sum(
        BASE_WEIGHTS[k] for k, is_active in active_signals.items() if is_active
    )

    norm_skill = _normalize_component_scores(raw_skill) if active_signals["skill"] else [0.0] * len(targets)
    norm_industry = _normalize_component_scores(raw_industry) if active_signals["industry"] else [0.0] * len(targets)
    norm_project = _normalize_component_scores(raw_project) if active_signals["project"] else [0.0] * len(targets)
    norm_goal = _normalize_component_scores(raw_goal) if active_signals["goal"] else [0.0] * len(targets)

    cand_interest_tokens = {i.lower() for i in cand_interests_list}
    results: List[ComputedFounderScore] = []

    for idx, t in enumerate(targets):
        if active_weight_sum > 0:
            weighted = 0.0
            if active_signals["skill"]:
                weighted += (BASE_WEIGHTS["skill"] / active_weight_sum) * norm_skill[idx]
            if active_signals["industry"]:
                weighted += (BASE_WEIGHTS["industry"] / active_weight_sum) * norm_industry[idx]
            if active_signals["project"]:
                weighted += (BASE_WEIGHTS["project"] / active_weight_sum) * norm_project[idx]
            if active_signals["goal"]:
                weighted += (BASE_WEIGHTS["goal"] / active_weight_sum) * norm_goal[idx]
        else:
            weighted = 0.0

        total_score = round(max(0.0, min(100.0, weighted)), 1)

        industry_lower = t.startup_industry.lower()
        industry_aligned = bool(cand_interests_text.strip()) and (
            any(
                tok in industry_lower or industry_lower in tok
                for tok in cand_interest_tokens
            )
            or norm_industry[idx] >= 45.0
        )

        matched_project = _find_best_matching_project(
            candidate.projects,
            target_project_texts[idx],
        )

        combined_concepts = list(
            dict.fromkeys(shared_concepts_proj[idx] + shared_concepts_ind[idx])
        )
        shared_terms = _extract_shared_keywords(
            f"{cand_project_text} {cand_goal_text}",
            target_full_texts[idx],
        )

        common_ground, explanation = _build_explanation(
            target=t,
            matching_skills=matching_skills_per_founder[idx],
            industry_aligned=industry_aligned,
            matched_project=matched_project,
            shared_concepts=combined_concepts,
            shared_terms=shared_terms,
            resume_boosted=bool(resume_excerpt),
        )

        results.append(
            ComputedFounderScore(
                founder_id=t.founder_id,
                total_score=total_score,
                skill_score=round(norm_skill[idx], 1),
                industry_score=round(norm_industry[idx], 1),
                project_score=round(norm_project[idx], 1),
                goal_score=round(norm_goal[idx], 1),
                match_category=_categorize_score(total_score),
                matching_skills=matching_skills_per_founder[idx],
                common_ground=common_ground,
                explanation=explanation,
            )
        )

    results.sort(key=lambda item: (-item.total_score, item.founder_id))
    return results


def run_founder_matching(
    db: Session,
    user_id: int,
    profile: CandidateProfile,
    use_semantic: Optional[bool] = None,
) -> List[FounderMatch]:
    founders = (
        db.query(Founder)
        .options(joinedload(Founder.startup))
        .order_by(Founder.id.asc())
        .all()
    )
    if not founders:
        return []

    latest_resume = (
        db.query(Resume)
        .filter(Resume.user_id == user_id)
        .order_by(Resume.created_at.desc())
        .first()
    )

    candidate_input = CandidateMatchInput(
        skills=list(profile.skills or []),
        programming_languages=list(profile.programming_languages or []),
        frameworks=list(profile.frameworks or []),
        interests=list(profile.interests or []),
        projects=list(profile.projects or []),
        work_experience=list(profile.work_experience or []),
        career_goals=profile.career_goals or "",
        education=profile.education or "",
        resume_text=latest_resume.extracted_text if latest_resume else "",
    )

    targets = [
        FounderMatchTarget(
            founder_id=f.id,
            founder_name=f.name,
            founder_designation=f.designation,
            founder_background=f.background or "",
            founder_skills_interests=list(f.skills_interests or []),
            startup_name=f.startup.name,
            startup_industry=f.startup.industry,
            startup_description=f.startup.description,
            startup_technologies=list(f.startup.technologies or []),
            startup_stage=f.startup.stage or "",
        )
        for f in founders
    ]

    computed = score_candidate_against_founders(
        candidate=candidate_input,
        targets=targets,
        use_semantic=use_semantic,
    )

    db.query(FounderMatch).filter(FounderMatch.user_id == user_id).delete()

    created_matches: List[FounderMatch] = []
    for item in computed:
        match_row = FounderMatch(
            user_id=user_id,
            founder_id=item.founder_id,
            total_score=item.total_score,
            skill_score=item.skill_score,
            industry_score=item.industry_score,
            project_score=item.project_score,
            goal_score=item.goal_score,
            match_category=item.match_category,
            matching_skills=item.matching_skills,
            common_ground=item.common_ground,
            explanation=item.explanation,
        )
        db.add(match_row)
        created_matches.append(match_row)

    db.commit()
    for m in created_matches:
        db.refresh(m)
    return created_matches
