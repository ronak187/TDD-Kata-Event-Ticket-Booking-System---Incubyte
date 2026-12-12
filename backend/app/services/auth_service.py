from app.core.errors import EmailAlreadyRegistered, InvalidCredentials
from app.core.security import create_access_token, hash_password, verify_password
from app.models.user import User, UserRole
from app.repositories.user_repo import UserRepository


class AuthService:
    """Business rules for registration and login. No FastAPI imports here."""

    def __init__(self, users: UserRepository):
        self.users = users

    def register(self, name: str, email: str, password: str) -> User:
        email = email.strip().lower()
        if self.users.get_by_email(email):
            raise EmailAlreadyRegistered()
        user = User(
            name=name.strip(),
            email=email,
            password_hash=hash_password(password),
            role=UserRole.USER,  # admins are created out-of-band, never via the API
        )
        return self.users.add(user)

    def login(self, email: str, password: str) -> tuple[User, str]:
        user = self.users.get_by_email(email.strip().lower())
        # Same error for unknown email and wrong password, so emails can't be probed.
        if user is None or not verify_password(password, user.password_hash):
            raise InvalidCredentials()
        return user, create_access_token(user.id, user.role.value)