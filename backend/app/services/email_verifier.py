from typing import List, Tuple

import dns.resolver
from email_validator import EmailNotValidError, validate_email


def verify_email_address(email: str, check_mx: bool = True) -> Tuple[bool, bool, List[str], str, str]:
    """
    Validates syntax and optionally checks DNS MX records.
    Never claims SMTP deliverability from syntax or MX checks alone.
    Returns: (syntax_valid, domain_valid, mx_records, status, notes)
    """
    cleaned = email.strip().lower()
    try:
        validated = validate_email(cleaned, check_deliverability=False)
        domain = validated.domain
    except EmailNotValidError as exc:
        return False, False, [], "Invalid", f"Syntax validation failed: {exc}"

    if not check_mx:
        return (
            True,
            False,
            [],
            "Syntax valid",
            "Syntax valid; domain MX check skipped.",
        )

    try:
        resolver = dns.resolver.Resolver()
        resolver.lifetime = 3.0
        answers = resolver.resolve(domain, "MX")
        mx_records = sorted(
            [str(rdata.exchange).rstrip(".") for rdata in answers],
        )
        if mx_records:
            return (
                True,
                True,
                mx_records,
                "Domain valid",
                "Syntax and MX records verified. Note: MX validity does not guarantee individual mailbox deliverability.",
            )
        return (
            True,
            False,
            [],
            "Risky",
            "Syntax valid, but no MX records were returned for this domain.",
        )
    except Exception as exc:
        return (
            True,
            False,
            [],
            "Syntax valid",
            f"Syntax valid; MX lookup could not be completed ({type(exc).__name__}).",
        )


def calculate_verification_cost(
    founders_count: int,
    discovery_cost_per_contact: float,
    verification_cost_per_contact: float,
) -> dict:
    total_discovery = round(founders_count * discovery_cost_per_contact, 2)
    total_verification = round(founders_count * verification_cost_per_contact, 2)
    total_cost = round(total_discovery + total_verification, 2)
    cost_per_1000 = round(
        1000 * (discovery_cost_per_contact + verification_cost_per_contact),
        2,
    )
    return {
        "founders_count": founders_count,
        "discovery_cost_per_contact": discovery_cost_per_contact,
        "verification_cost_per_contact": verification_cost_per_contact,
        "total_discovery_cost": total_discovery,
        "total_verification_cost": total_verification,
        "total_cost": total_cost,
        "cost_per_1000_founders": cost_per_1000,
    }

