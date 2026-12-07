from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import rate_limit
from app.core.security import get_current_user
from app.models.models import User
from app.schemas.auth import TokenResponse, UserLogin, UserRegister, UserResponse
from app.services.auth_service import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    return AuthService(db)


@router.post(
    "/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(rate_limit(30, 60, "auth_register"))],
)
def register(
    payload: UserRegister,
    service: AuthService = Depends(get_auth_service),
):
    return service.register(payload)


@router.post(
    "/login",
    response_model=TokenResponse,
    dependencies=[Depends(rate_limit(30, 60, "auth_login"))],
)
def login(
    payload: UserLogin,
    service: AuthService = Depends(get_auth_service),
):
    return service.login(payload)


@router.get("/me", response_model=UserResponse)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user
