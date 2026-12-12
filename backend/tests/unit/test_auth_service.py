import pytest

from app.core.errors import EmailAlreadyRegistered, InvalidCredentials
from app.core.security import decode_access_token, verify_password
from app.models.user import User, UserRole
from app.services.auth_service import AuthService


class FakeUserRepository:
    """In-memory stand-in for UserRepository (fine for unit tests only)."""

    def __init__(self):
        self.users: list[User] = []

    def get_by_email(self, email):
        return next((u for u in self.users if u.email == email), None)

    def get_by_id(self, user_id):
        return next((u for u in self.users if u.id == user_id), None)

    def add(self, user):
        user.id = len(self.users) + 1
        self.users.append(user)
        return user


@pytest.fixture
def repo():
    return FakeUserRepository()


@pytest.fixture
def service(repo):
    return AuthService(repo)


def test_register_creates_a_regular_user(service):
    user = service.register("Asha", "asha@example.com", "StrongPass123")
    assert user.id is not None
    assert user.role == UserRole.USER


def test_register_stores_a_hash_not_the_password(service):
    user = service.register("Asha", "asha@example.com", "StrongPass123")
    assert user.password_hash != "StrongPass123"
    assert verify_password("StrongPass123", user.password_hash)


def test_register_normalizes_email_and_trims_name(service):
    user = service.register("  Asha  ", "  Asha@Example.COM ", "StrongPass123")
    assert user.email == "asha@example.com"
    assert user.name == "Asha"


def test_register_rejects_duplicate_email(service):
    service.register("Asha", "asha@example.com", "StrongPass123")
    with pytest.raises(EmailAlreadyRegistered):
        service.register("Other", "asha@example.com", "AnotherPass123")


def test_register_rejects_duplicate_email_with_different_case(service):
    service.register("Asha", "asha@example.com", "StrongPass123")
    with pytest.raises(EmailAlreadyRegistered):
        service.register("Other", "ASHA@example.com", "AnotherPass123")


def test_login_returns_user_and_valid_token(service):
    registered = service.register("Asha", "asha@example.com", "StrongPass123")
    user, token = service.login("asha@example.com", "StrongPass123")
    payload = decode_access_token(token)
    assert user.id == registered.id
    assert payload["sub"] == str(registered.id)
    assert payload["role"] == "user"


def test_login_is_case_insensitive_on_email(service):
    service.register("Asha", "asha@example.com", "StrongPass123")
    user, _ = service.login("ASHA@Example.com", "StrongPass123")
    assert user.email == "asha@example.com"


def test_login_rejects_wrong_password(service):
    service.register("Asha", "asha@example.com", "StrongPass123")
    with pytest.raises(InvalidCredentials):
        service.login("asha@example.com", "WrongPass123")


def test_login_rejects_unknown_email(service):
    with pytest.raises(InvalidCredentials):
        service.login("nobody@example.com", "StrongPass123")


def test_login_gives_same_error_message_for_wrong_password_and_unknown_email(service):
    service.register("Asha", "asha@example.com", "StrongPass123")
    with pytest.raises(InvalidCredentials) as wrong_password:
        service.login("asha@example.com", "WrongPass123")
    with pytest.raises(InvalidCredentials) as unknown_email:
        service.login("nobody@example.com", "WrongPass123")
    assert str(wrong_password.value) == str(unknown_email.value)