import smtplib
from datetime import datetime, timezone
from email.message import EmailMessage
from typing import Tuple

from app.core.config import get_settings


def send_safe_test_email(
    recipient_email: str,
    subject: str,
    body: str,
) -> Tuple[bool, str, datetime]:
    """
    Sends a test email via configured SMTP (Gmail App Password) or runs in
    clearly labelled Simulated Demo Mode when SMTP credentials are absent.
    Caller must enforce that recipient_email == authenticated user's verified email.
    """
    settings = get_settings()
    sent_at = datetime.now(timezone.utc)

    if not settings.smtp_configured:
        return (
            True,
            f"SIMULATED TEST SEND: SMTP is not configured in environment variables. Recorded safe preview delivery to {recipient_email}.",
            sent_at,
        )

    msg = EmailMessage()
    sender_email = settings.SMTP_FROM_EMAIL or settings.SMTP_USER
    msg["From"] = f"{settings.SMTP_FROM_NAME} <{sender_email}>"
    msg["To"] = recipient_email
    msg["Subject"] = f"[ReachFound Test] {subject}"
    msg.set_content(body)

    try:
        with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=15) as server:
            server.ehlo()
            server.starttls()
            server.ehlo()
            server.login(settings.SMTP_USER, settings.SMTP_PASSWORD)
            server.send_message(msg)
        return (
            False,
            f"SMTP SENT: Delivered test email to {recipient_email} via {settings.SMTP_HOST}:{settings.SMTP_PORT}.",
            sent_at,
        )
    except Exception as exc:
        raise RuntimeError(f"SMTP delivery failed: {exc}") from exc

