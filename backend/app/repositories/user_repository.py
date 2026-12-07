from typing import Optional

from sqlalchemy.orm import Session

from app.models.models import User, UserSettings


class UserRepository:
    """Data-access operations for user accounts and user preferences."""

    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: int) -> Optional[User]:
        return self.db.query(User).filter(User.id == user_id).first()

    def get_by_email(self, email: str) -> Optional[User]:
        return self.db.query(User).filter(User.email == email.lower().strip()).first()

    def create(self, *, full_name: str, email: str, hashed_password: str) -> User:
        user = User(
            full_name=full_name,
            email=email.lower().strip(),
            hashed_password=hashed_password,
        )
        self.db.add(user)
        self.db.flush()
        return user

    def get_settings(self, user_id: int) -> Optional[UserSettings]:
        return self.db.query(UserSettings).filter(UserSettings.user_id == user_id).first()

    def create_settings(self, user_id: int) -> UserSettings:
        row = UserSettings(user_id=user_id)
        self.db.add(row)
        self.db.flush()
        return row
