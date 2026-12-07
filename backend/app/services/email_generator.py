from typing import Any, Dict, List, Optional, Tuple

import httpx

from app.core.config import get_settings
from app.models.models import CandidateProfile, Founder, FounderMatch, Startup


def _build_common_ground(
    profile: CandidateProfile,
    founder: Founder,
    startup: Startup,
    match: Optional[FounderMatch],
    selected_project_title: Optional[str] = None,
) -> Tuple[List[str], Optional[Dict[str, Any]], List[str]]:
    matching_skills = list(match.matching_skills or []) if match else []
    if not matching_skills:
        cand_skills = {
            s.lower(): s
            for s in (
                (profile.skills or [])
                + (profile.programming_languages or [])
                + (profile.frameworks or [])
            )
        }
        target_terms = (startup.technologies or []) + (founder.skills_interests or [])
        matching_skills = list(
            dict.fromkeys(
                cand_skills[t.lower()] for t in target_terms if t.lower() in cand_skills
            )
        )

    selected_project: Optional[Dict[str, Any]] = None
    projects = profile.projects or []
    if selected_project_title:
        for p in projects:
            if str(p.get("title", "")).strip().lower() == selected_project_title.strip().lower():
                selected_project = p
                break
    if not selected_project and projects:
        target_blob = f"{startup.description} {' '.join(startup.technologies or [])}".lower()
        for p in projects:
            p_techs = [str(t).lower() for t in (p.get("technologies") or [])]
            if any(t in target_blob for t in p_techs):
                selected_project = p
                break
        if not selected_project:
            selected_project = projects[0]

    common_ground: List[str] = []
    if matching_skills:
        common_ground.append(f"Shared stack: {', '.join(matching_skills[:4])}")
    if selected_project and selected_project.get("title"):
        common_ground.append(f"Project: {selected_project['title']}")
    if startup.industry:
        common_ground.append(f"Sector focus: {startup.industry}")

    return matching_skills, selected_project, common_ground


def _word_count(text: str) -> int:
    return len([w for w in text.split() if w.strip()])


def _try_local_llm(
    prompt: str,
) -> Optional[Tuple[str, str]]:
    settings = get_settings()
    base_url = settings.LOCAL_LLM_BASE_URL.strip().rstrip("/")
    if not base_url:
        return None
    try:
        resp = httpx.post(
            f"{base_url}/api/generate",
            json={
                "model": settings.LOCAL_LLM_MODEL,
                "prompt": prompt,
                "stream": False,
            },
            timeout=15.0,
        )
        if resp.status_code != 200:
            return None
        raw = resp.json().get("response", "").strip()
        if "SUBJECT:" in raw and "BODY:" in raw:
            _, rest = raw.split("SUBJECT:", 1)
            subj, body = rest.split("BODY:", 1)
            subj = subj.strip().splitlines()[0].strip()
            body = body.strip()
            wc = _word_count(body)
            if subj and 70 <= wc <= 170:
                return subj, body
    except Exception:
        return None
    return None


def _build_deterministic_email(
    profile: CandidateProfile,
    founder: Founder,
    startup: Startup,
    matching_skills: List[str],
    selected_project: Optional[Dict[str, Any]],
    tone: str,
    custom_note: Optional[str],
) -> Tuple[str, str]:
    first_name = founder.name.split()[0] if founder.name else "there"
    candidate_name = (profile.full_name or "Candidate").strip()
    edu_parts = [p for p in [profile.education, profile.university] if p]
    edu_phrase = " from " + ", ".join(edu_parts) if edu_parts else ""

    skills_phrase = (
        ", ".join(matching_skills[:3])
        if matching_skills
        else ", ".join((profile.skills or profile.programming_languages or [])[:3])
    )

    project_sentence = ""
    if selected_project and selected_project.get("title"):
        p_title = str(selected_project["title"]).strip()
        p_techs = selected_project.get("technologies") or []
        p_desc = str(selected_project.get("description") or "").strip()
        if p_techs:
            project_sentence = (
                f"Recently, I built {p_title} using {', '.join(p_techs[:3])}, "
                f"which gave me hands-on experience in problems relevant to {startup.name}'s work in {startup.industry}."
            )
        elif p_desc:
            short_desc = p_desc[:110].rstrip("., ")
            project_sentence = (
                f"Recently, I worked on {p_title} ({short_desc}), "
                f"building practical experience relevant to {startup.industry}."
            )
        else:
            project_sentence = (
                f"Recently, I built {p_title}, which deepened my interest in {startup.industry} engineering."
            )
    elif skills_phrase:
        project_sentence = (
            f"I have been building hands-on software projects with {skills_phrase}, "
            f"and I closely follow teams solving real problems in {startup.industry}."
        )
    else:
        project_sentence = (
            f"I have been studying practical product and engineering work across {startup.industry} teams in India."
        )

    note_sentence = f" {custom_note.strip()}" if custom_note and custom_note.strip() else ""

    if tone == "Friendly":
        subject = (
            f"Quick hello from a {skills_phrase.split(',')[0].strip()} builder following {startup.name}"
            if skills_phrase
            else f"Quick note on {startup.name}'s work in {startup.industry}"
        )
        opening = (
            f"Hi {first_name},\n\n"
            f"I have been following {startup.name}'s work in {startup.industry}, especially how your team is building "
            f"with {skills_phrase}."
            if skills_phrase
            else f"Hi {first_name},\n\nI have been following what you and the team at {startup.name} are building in {startup.industry}."
        )
        intro = f"I'm {candidate_name}, a student/early-career builder{edu_phrase}."
        cta = (
            f"I would really value 15 minutes to hear your perspective on building in {startup.industry} "
            f"and share what I have been working on—no pressure at all if your schedule is packed.{note_sentence}"
        )
        closing = f"Warm regards,\n{candidate_name}"
    elif tone == "Concise":
        subject = (
            f"{candidate_name} <> {startup.name} ({skills_phrase.split(',')[0].strip()})"
            if skills_phrase
            else f"Connecting on {startup.name}'s {startup.industry} work"
        )
        opening = (
            f"Hi {first_name},\n\n"
            f"As {founder.designation} at {startup.name}, your focus on {startup.industry}"
            + (f" and technologies like {skills_phrase}" if skills_phrase else "")
            + " stood out to me."
        )
        intro = f"I am {candidate_name}{edu_phrase}."
        cta = (
            f"If you are open to a brief 10-minute chat or sharing advice on breaking into {startup.industry} product teams, "
            f"I would appreciate connecting.{note_sentence}"
        )
        closing = f"Best,\n{candidate_name}"
    else:  # Professional
        subject = (
            f"Connecting on {startup.name}'s work in {startup.industry} — {candidate_name}"
        )
        opening = (
            f"Dear {first_name},\n\n"
            f"I came across your work as {founder.designation} at {startup.name} while researching "
            f"{startup.industry} startups in India"
            + (f" working with {skills_phrase}." if skills_phrase else ".")
        )
        intro = (
            f"I am {candidate_name}, an aspiring software and product builder{edu_phrase}."
        )
        cta = (
            f"I am reaching out to learn from your journey building {startup.name} and explore how early-career engineers "
            f"can contribute meaningfully to teams in {startup.industry}. Would you be open to a brief 15-minute conversation next week?{note_sentence}"
        )
        closing = f"Best regards,\n{candidate_name}"

    body = f"{opening}\n\n{intro} {project_sentence}\n\n{cta}\n\n{closing}"
    return subject, body


def generate_personalized_email(
    profile: CandidateProfile,
    founder: Founder,
    startup: Startup,
    match: Optional[FounderMatch],
    tone: str = "Professional",
    selected_project_title: Optional[str] = None,
    custom_note: Optional[str] = None,
) -> Dict[str, Any]:
    matching_skills, selected_project, common_ground = _build_common_ground(
        profile=profile,
        founder=founder,
        startup=startup,
        match=match,
        selected_project_title=selected_project_title,
    )

    llm_prompt = (
        f"Write a natural, factual cold networking email (85 to 140 words) from candidate {profile.full_name or 'Candidate'} "
        f"to {founder.name} ({founder.designation} at {startup.name}).\n"
        f"Tone: {tone}.\n"
        f"Verified startup description: {startup.description}\n"
        f"Verified matching skills: {', '.join(matching_skills[:4]) or 'None listed'}\n"
        f"Candidate education: {profile.education or ''} {profile.university or ''}\n"
        f"Candidate project: {selected_project or 'None'}\n"
        f"Rules: Use ONLY provided facts. Do not invent achievements, hiring claims, or personal ties. Avoid cliches.\n"
        f"Format:\nSUBJECT: <subject>\nBODY:\n<body>"
    )
    llm_result = _try_local_llm(llm_prompt)
    if llm_result:
        subject, body = llm_result
        mode = "local_llm"
    else:
        subject, body = _build_deterministic_email(
            profile=profile,
            founder=founder,
            startup=startup,
            matching_skills=matching_skills,
            selected_project=selected_project,
            tone=tone,
            custom_note=custom_note,
        )
        mode = "grounded_template_engine"

    return {
        "founder_id": founder.id,
        "founder_name": founder.name,
        "startup_name": startup.name,
        "subject": subject,
        "body": body,
        "word_count": _word_count(body),
        "tone": tone,
        "common_ground": common_ground,
        "generation_mode": mode,
    }

