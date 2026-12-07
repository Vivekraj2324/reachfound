import re
from typing import Any, Dict, List, Optional, Tuple
import pymupdf as fitz  # PyMuPDF


PROGRAMMING_LANGUAGES = [
    "Python", "TypeScript", "JavaScript", "Java", "C++", "C#", "C", "Go", "Rust",
    "Kotlin", "Swift", "SQL", "Ruby", "PHP", "Scala", "R", "Dart", "Bash",
]

FRAMEWORKS_AND_LIBS = [
    "React", "Next.js", "Vue", "Angular", "Tailwind CSS", "FastAPI", "Django", "Flask",
    "Node.js", "Express", "Spring Boot", "PyTorch", "TensorFlow", "Scikit-learn",
    "LangChain", "Hugging Face", "Transformers", "Pandas", "NumPy", "PostgreSQL",
    "MongoDB", "Redis", "Docker", "Kubernetes", "AWS", "GCP", "Azure", "GraphQL",
    "Vite", "SQLAlchemy", "Flutter", "React Native", "Firebase", "Supabase",
]

DOMAIN_SKILLS = [
    "Machine Learning", "Deep Learning", "Natural Language Processing", "NLP",
    "Computer Vision", "Generative AI", "LLM", "RAG", "Data Engineering",
    "Data Analysis", "Backend Development", "Frontend Development", "Full Stack",
    "System Design", "REST API", "Microservices", "DevOps", "CI/CD",
    "Cloud Computing", "Product Management", "UI/UX", "Distributed Systems",
    "FinTech", "Payments", "Cybersecurity", "Testing", "Agile", "Git",
]

INTEREST_KEYWORDS = [
    "Artificial Intelligence", "AI", "Machine Learning", "SaaS", "Fintech",
    "Healthtech", "Developer Tools", "DevTools", "E-commerce", "B2B",
    "Open Source", "Cloud Infrastructure", "Product Engineering", "Startups",
    "Data Science", "LLMs", "Automation",
]

SECTION_HEADERS = {
    "summary": [
        "summary", "objective", "career objective", "about", "profile",
        "career summary", "professional summary",
    ],
    "education": [
        "education", "academic", "academics", "qualifications",
        "academic background", "education & qualifications",
    ],
    "skills": [
        "skills", "technical skills", "technologies", "core competencies",
        "skills & tools", "skills & technologies", "languages & frameworks",
    ],
    "projects": [
        "projects", "academic projects", "personal projects",
        "key projects", "relevant projects", "selected projects",
    ],
    "experience": [
        "experience", "work experience", "internships", "employment",
        "professional experience", "work experience & internships",
    ],
    "certifications": [
        "certifications", "certificates", "licenses", "awards",
        "certifications & awards",
    ],
    "interests": ["interests", "areas of interest", "hobbies"],
}


def extract_pdf_text(pdf_bytes: bytes) -> str:
    doc = fitz.open(stream=pdf_bytes, filetype="pdf")
    try:
        pages = [page.get_text("text") for page in doc]
        return "\n".join(pages).strip()
    finally:
        doc.close()


def _match_terms(text: str, catalog: List[str]) -> List[str]:
    found: List[str] = []
    lowered = text.lower()
    for term in catalog:
        if term in {"C++", "C#"}:
            if term.lower() in lowered:
                found.append(term)
        elif term in {"C", "R"}:
            # Match standalone 'C' or 'R' only in delimited skill lists, never inside C.S.E. or R&D
            pattern = rf"(?:^|[\s,|/:;])({re.escape(term)})(?=$|[\s,|/:;])"
            if re.search(pattern, text):
                found.append(term)
        else:
            escaped = re.escape(term.lower())
            pattern = rf"(?<![a-z0-9]){escaped}(?![a-z0-9])"
            if re.search(pattern, lowered):
                found.append(term)
    return found


def _split_sections(text: str) -> Dict[str, List[str]]:
    sections: Dict[str, List[str]] = {"header": []}
    current_section = "header"

    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        cleaned = re.sub(r"[:\-_|]+$", "", line.lower()).strip()
        matched_section: Optional[str] = None
        for key, aliases in SECTION_HEADERS.items():
            if cleaned in aliases:
                matched_section = key
                break
        if matched_section:
            current_section = matched_section
            sections.setdefault(current_section, [])
        else:
            sections.setdefault(current_section, []).append(line)
    return sections


def _extract_name(header_lines: List[str], email: Optional[str]) -> Tuple[Optional[str], str]:
    for line in header_lines[:5]:
        if email and email in line:
            continue
        if any(tok in line.lower() for tok in ["http", "github", "linkedin", "@", "phone", "resume", "cv"]):
            continue
        if re.search(r"\d{5,}", line):
            continue
        words = line.split()
        if 1 <= len(words) <= 4 and all(re.match(r"^[A-Za-z.\-']+$", w) for w in words):
            return line.strip(), "high"
    return None, "low"


def _extract_education(edu_lines: List[str]) -> Tuple[Optional[str], Optional[str], str]:
    if not edu_lines:
        return None, None, "missing"
    joined = " | ".join(edu_lines[:4])
    university: Optional[str] = None
    degree: Optional[str] = None

    uni_pattern = re.compile(
        r"([A-Za-z0-9,&.\- ]*(?:University|Institute|College|IIT|NIT|IIIT|BITS|VIT|SRM|Academy|School)[A-Za-z0-9,&.\- ]*)",
        re.IGNORECASE,
    )
    deg_pattern = re.compile(
        r"((?:B\.?Tech|B\.?E\.?|M\.?Tech|M\.?S\.?|B\.?Sc|M\.?Sc|BCA|MCA|MBA|Ph\.?D|Bachelor|Master)[^|]*)",
        re.IGNORECASE,
    )

    for line in edu_lines:
        if not university:
            m_uni = uni_pattern.search(line)
            if m_uni:
                university = m_uni.group(1).strip(" ,|-")
        if not degree:
            m_deg = deg_pattern.search(line)
            if m_deg:
                degree = m_deg.group(1).strip(" ,|-")

    if degree and university:
        return degree, university, "high"
    if degree or university:
        return degree or joined[:200], university, "medium"
    return joined[:200], None, "low"


def _extract_projects(project_lines: List[str], all_tech: List[str]) -> Tuple[List[Dict[str, Any]], str]:
    if not project_lines:
        return [], "missing"
    projects: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None

    for line in project_lines:
        is_bullet = line.startswith(("•", "-", "*", "–"))
        clean_line = line.lstrip("•-*– ").strip()
        if not clean_line:
            continue
        if not is_bullet and len(clean_line.split()) <= 14 and ("|" in clean_line or ":" in clean_line or len(projects) == 0 or (current and current["description"])):
            if current:
                projects.append(current)
            title = clean_line.split("|")[0].split(":")[0].strip()
            rest = clean_line[len(title):].lstrip(" |:-").strip()
            techs = _match_terms(clean_line, all_tech)
            current = {
                "title": title[:120],
                "description": rest,
                "technologies": techs,
                "url": None,
            }
        else:
            if not current:
                current = {
                    "title": clean_line[:80],
                    "description": clean_line,
                    "technologies": _match_terms(clean_line, all_tech),
                    "url": None,
                }
            else:
                current["description"] = (
                    f"{current['description']} {clean_line}".strip()
                    if current["description"]
                    else clean_line
                )
                for t in _match_terms(clean_line, all_tech):
                    if t not in current["technologies"]:
                        current["technologies"].append(t)
    if current:
        projects.append(current)

    confidence = "high" if projects and any(p["description"] for p in projects) else "medium"
    return projects[:8], confidence


def _extract_experience(exp_lines: List[str]) -> Tuple[List[Dict[str, Any]], str]:
    if not exp_lines:
        return [], "missing"
    entries: List[Dict[str, Any]] = []
    current: Optional[Dict[str, Any]] = None

    for line in exp_lines:
        is_bullet = line.startswith(("•", "-", "*", "–"))
        clean_line = line.lstrip("•-*– ").strip()
        if not clean_line:
            continue
        if not is_bullet and (
            "|" in clean_line
            or " at " in clean_line.lower()
            or " - " in clean_line
            or re.search(r"20\d{2}|present", clean_line, re.IGNORECASE)
        ):
            if current:
                entries.append(current)
            parts = re.split(r"\s*[|\-–]\s*|\s+at\s+", clean_line, maxsplit=2, flags=re.IGNORECASE)
            role = parts[0].strip() if len(parts) >= 1 else clean_line
            org = parts[1].strip() if len(parts) >= 2 else ""
            duration = parts[2].strip() if len(parts) >= 3 else ""
            current = {
                "role": role[:120],
                "organization": org[:120],
                "duration": duration[:80],
                "description": "",
            }
        else:
            if not current:
                current = {
                    "role": clean_line[:100],
                    "organization": "",
                    "duration": "",
                    "description": clean_line,
                }
            else:
                current["description"] = (
                    f"{current['description']} {clean_line}".strip()
                    if current["description"]
                    else clean_line
                )
    if current:
        entries.append(current)

    confidence = "high" if entries and any(e["organization"] or e["description"] for e in entries) else "low"
    return entries[:8], confidence


def parse_resume_text(text: str) -> Tuple[Dict[str, Any], Dict[str, str], List[str]]:
    sections = _split_sections(text)

    email_match = re.search(r"[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}", text)
    email = email_match.group(0).lower() if email_match else None

    phone_match = re.search(r"(?:\+91[\-\s]?)?[6-9]\d{9}|\+?\d[\d\-\s]{8,14}\d", text)
    phone = phone_match.group(0).strip() if phone_match else None

    full_name, name_conf = _extract_name(sections.get("header", []), email)
    education, university, edu_conf = _extract_education(sections.get("education", []))

    languages = _match_terms(text, PROGRAMMING_LANGUAGES)
    frameworks = _match_terms(text, FRAMEWORKS_AND_LIBS)
    domain_skills = _match_terms(text, DOMAIN_SKILLS)

    # Combine unique skills without inventing anything outside resume text
    skills = list(dict.fromkeys(languages + frameworks + domain_skills))

    all_tech = PROGRAMMING_LANGUAGES + FRAMEWORKS_AND_LIBS + DOMAIN_SKILLS
    projects, proj_conf = _extract_projects(sections.get("projects", []), all_tech)
    work_experience, exp_conf = _extract_experience(sections.get("experience", []))

    cert_lines = [line.lstrip("•-*– ").strip() for line in sections.get("certifications", []) if line.strip()]
    interests = _match_terms(
        "\n".join(sections.get("interests", [])) + "\n" + "\n".join(sections.get("summary", [])),
        INTEREST_KEYWORDS,
    )
    if not interests:
        interests = _match_terms(text, INTEREST_KEYWORDS)[:5]

    summary_lines = sections.get("summary", [])
    career_goals = " ".join(summary_lines[:3]).strip() if summary_lines else None

    confidence: Dict[str, str] = {
        "full_name": name_conf if full_name else "missing",
        "email": "high" if email else "missing",
        "phone": "high" if phone else "optional",
        "education": edu_conf,
        "university": "high" if university else "low",
        "skills": "high" if len(skills) >= 3 else ("medium" if skills else "missing"),
        "programming_languages": "high" if languages else "low",
        "frameworks": "high" if frameworks else "low",
        "projects": proj_conf,
        "work_experience": exp_conf,
        "certifications": "high" if cert_lines else "optional",
        "interests": "medium" if interests else "low",
        "career_goals": "high" if career_goals else "missing",
    }

    fields_needing_review = [
        field
        for field, level in confidence.items()
        if level in {"low", "missing"}
    ]

    parsed = {
        "full_name": full_name,
        "email": email,
        "phone": phone,
        "education": education,
        "university": university,
        "skills": skills,
        "programming_languages": languages,
        "frameworks": frameworks,
        "projects": projects,
        "work_experience": work_experience,
        "certifications": cert_lines[:10],
        "interests": interests,
        "career_goals": career_goals,
    }
    return parsed, confidence, fields_needing_review


def calculate_completeness_score(profile_data: Dict[str, Any]) -> int:
    weights = [
        (bool(profile_data.get("full_name")), 10),
        (bool(profile_data.get("email")), 10),
        (bool(profile_data.get("education") or profile_data.get("university")), 15),
        (bool(profile_data.get("skills")), 20),
        (bool(profile_data.get("programming_languages") or profile_data.get("frameworks")), 10),
        (bool(profile_data.get("projects")), 15),
        (bool(profile_data.get("work_experience")), 5),
        (bool(profile_data.get("interests")), 5),
        (bool(profile_data.get("career_goals")), 10),
    ]
    return min(100, sum(score for present, score in weights if present))
