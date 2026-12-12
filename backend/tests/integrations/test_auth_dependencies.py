from datetime import datetime, timedelta, timezone

import jwt
import pytest
from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.api.deps import get_current_user, require_admin
from app.core.config import settings
from app.core.database import get_db
from app.core.errors import DomainError
from app.core.security import ALGORITHM, create_access_token, hash_password
from main import domain_error_handler
from app.models.user import User, UserRole



@pytest.fixture
def protected_client(db_session):
    app = FastAPI()

    @app.get("/me")
    def me(user: User = Depends(get_current_user)):
        return {"id": user.id}

    @app.get("/admin-only")
    def admin_only(user: User = Depends(require_admin)):
        return {"id": user.id}

    app.add_exception_handler(DomainError, domain_error_handler)
    app.dependency_overrides[get_db] = lambda: db_session
    return TestClient(app)


def make_user(db_session, email="asha@example.com", role=UserRole.USER) -> User:
    user = User(name="Asha", email=email, password_hash=hash_password("StrongPass123"), role=role)
    db_session.add(user)
    db_session.flush()
    return user


def bearer(token: str) -> dict:
    return {"Authorization": f"Bearer {token}"}


def test_missing_token_returns_401(protected_client):
    response = protected_client.get("/me")
    assert response.status_code == 401
    assert response.json()["detail"] == "Authentication required"


def test_garbage_token_returns_401(protected_client):
    assert protected_client.get("/me", headers=bearer("garbage")).status_code == 401


def test_expired_token_returns_401(protected_client, db_session):
    user = make_user(db_session)
    expired = jwt.encode(
        {"sub": str(user.id), "role": "user", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        settings.jwt_secret,
        algorithm=ALGORITHM,
    )
    assert protected_client.get("/me", headers=bearer(expired)).status_code == 401


def test_token_signed_with_another_secret_returns_401(protected_client, db_session):
    user = make_user(db_session)
    forged = jwt.encode(
        {"sub": str(user.id), "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        "some-other-secret-that-is-long-enough-123",
        algorithm=ALGORITHM,
    )
    assert protected_client.get("/me", headers=bearer(forged)).status_code == 401


def test_token_for_a_user_that_no_longer_exists_returns_401(protected_client):
    token = create_access_token(user_id=999999, role="user")
    assert protected_client.get("/me", headers=bearer(token)).status_code == 401


def test_valid_token_returns_current_user(protected_client, db_session):
    user = make_user(db_session)
    response = protected_client.get("/me", headers=bearer(create_access_token(user.id, "user")))
    assert response.status_code == 200
    assert response.json() == {"id": user.id}


def test_regular_user_gets_403_on_admin_route(protected_client, db_session):
    user = make_user(db_session)
    response = protected_client.get(
        "/admin-only", headers=bearer(create_access_token(user.id, "user"))
    )
    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_admin_can_access_admin_route(protected_client, db_session):
    admin = make_user(db_session, email="admin@example.com", role=UserRole.ADMIN)
    response = protected_client.get(
        "/admin-only", headers=bearer(create_access_token(admin.id, "admin"))
    )
    assert response.status_code == 200


def test_role_is_read_from_database_not_from_token(protected_client, db_session):
    """A token claiming admin must not grant admin rights to a regular user."""
    user = make_user(db_session)
    token_claiming_admin = create_access_token(user.id, "admin")
    response = protected_client.get("/admin-only", headers=bearer(token_claiming_admin))
    assert response.status_code == 403