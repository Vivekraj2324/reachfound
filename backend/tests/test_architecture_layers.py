"""Unit and layer-isolation tests for core utilities, repositories, services, and security."""

from fastapi import status

from app.core.exceptions import RateLimitError
from app.core.rate_limit import SlidingWindowRateLimiter
from app.repositories import FounderRepository, StartupRepository, UserRepository
from app.schemas.auth import UserRegister
from app.services.auth_service import AuthService


def test_rate_limiter_enforces_window_and_resets():
    limiter = SlidingWindowRateLimiter()
    limiter.check("login:127.0.0.1", max_requests=2, window_seconds=60)
    limiter.check("login:127.0.0.1", max_requests=2, window_seconds=60)

    raised = False
    try:
        limiter.check("login:127.0.0.1", max_requests=2, window_seconds=60)
    except RateLimitError as exc:
        raised = True
        assert exc.status_code == status.HTTP_429_TOO_MANY_REQUESTS
        assert exc.headers and "Retry-After" in exc.headers
    assert raised is True

    limiter.reset()
    limiter.check("login:127.0.0.1", max_requests=2, window_seconds=60)


def test_auth_service_provisions_profile_and_settings_atomically(db_session):
    service = AuthService(db_session)
    token_res = service.register(
        UserRegister(
            email="layer.test@example.com",
            full_name="Layer Architect",
            password="StrongPassword123",
        )
    )
    assert token_res.access_token
    assert token_res.user.email == "layer.test@example.com"

    user_repo = UserRepository(db_session)
    created = user_repo.get_by_email("layer.test@example.com")
    assert created is not None
    assert user_repo.get_settings(created.id) is not None


def test_repositories_and_structured_error_format(client, db_session):
    startups = StartupRepository(db_session)
    founders = FounderRepository(db_session)
    assert startups.count() >= 30
    assert founders.count() >= 30

    # Verify centralized structured error response retains both `detail` and `error`
    unauth = client.get("/api/profile")
    assert unauth.status_code == 401
    payload = unauth.json()
    assert "detail" in payload
    assert payload["error"]["code"] == "http_401"
    assert "X-Request-ID" in unauth.headers
