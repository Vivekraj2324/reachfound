from sqlalchemy.orm import Session

from app.core.database import transaction_scope
from app.core.exceptions import ConflictError, UnauthorizedError
from app.core.security import create_access_token, hash_password, verify_password
from app.repositories import ProfileRepository, UserRepository
from app.schemas.auth import TokenResponse, UserLogin, UserRegister, UserResponse


class AuthService:
    """Authentication and initial account provisioning service."""

    def __init__(self, db: Session) -> None:
        self.db = db
        self.users = UserRepository(db)
        self.profiles = ProfileRepository(db)

    def register(self, payload: UserRegister) -> TokenResponse:
        if self.users.get_by_email(payload.email):
            raise ConflictError("An account with this email already exists")

        with transaction_scope(self.db):
            user = self.users.create(
                full_name=payload.full_name.strip(),
                email=payload.email,
                hashed_password=hash_password(payload.password),
            )
            self.profiles.create_default(
                user_id=user.id,
                full_name=user.full_name,
                email=user.email,
            )
            self.users.create_settings(user.id)

        self.db.refresh(user)
        token = create_access_token(subject=str(user.id))
        return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

    def login(self, payload: UserLogin) -> TokenResponse:
        user = self.users.get_by_email(payload.email)
        if not user or not verify_password(payload.password, user.hashed_password):
            raise UnauthorizedError(
                "Invalid email or password",
                headers={"WWW-Authenticate": "Bearer"},
            )
        if not user.is_active:
            raise UnauthorizedError(
                "User account is inactive",
                headers={"WWW-Authenticate": "Bearer"},
            )

        token = create_access_token(subject=str(user.id))
        return TokenResponse(access_token=token, user=UserResponse.model_validate(user))

