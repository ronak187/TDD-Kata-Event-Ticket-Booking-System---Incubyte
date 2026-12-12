VALID = {"name": "Asha", "email": "asha@example.com", "password": "StrongPass123"}


def register(client, **overrides):
    return client.post("/api/auth/register", json={**VALID, **overrides})


def test_register_returns_201_without_password_fields(client):
    response = register(client)
    body = response.json()
    assert response.status_code == 201
    assert body["email"] == "asha@example.com"
    assert body["role"] == "user"
    assert "password" not in body
    assert "password_hash" not in body


def test_register_lowercases_email_in_response(client):
    response = register(client, email="Asha@Example.com")
    assert response.json()["email"] == "asha@example.com"


def test_register_duplicate_email_returns_409_with_clear_message(client):
    register(client)
    response = register(client, name="Other")
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_register_duplicate_email_different_case_returns_409(client):
    register(client)
    assert register(client, email="ASHA@example.com").status_code == 409


def test_register_cannot_choose_own_role(client):
    response = register(client, role="admin")
    assert response.status_code == 201
    assert response.json()["role"] == "user"


def test_register_rejects_invalid_email(client):
    assert register(client, email="not-an-email").status_code == 422


def test_register_rejects_short_password(client):
    assert register(client, password="short").status_code == 422


def test_register_rejects_password_longer_than_72_characters(client):
    assert register(client, password="a" * 73).status_code == 422


def test_register_rejects_missing_fields(client):
    response = client.post("/api/auth/register", json={"email": "asha@example.com"})
    assert response.status_code == 422


def test_login_returns_token_and_user(client):
    register(client)
    response = client.post(
        "/api/auth/login", json={"email": "asha@example.com", "password": "StrongPass123"}
    )
    body = response.json()
    assert response.status_code == 200
    assert body["token_type"] == "bearer"
    assert body["access_token"]
    assert body["user"]["email"] == "asha@example.com"
    assert "password_hash" not in body["user"]


def test_login_with_wrong_password_returns_401(client):
    register(client)
    response = client.post(
        "/api/auth/login", json={"email": "asha@example.com", "password": "WrongPass123"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_with_unknown_email_returns_same_401_message(client):
    response = client.post(
        "/api/auth/login", json={"email": "nobody@example.com", "password": "StrongPass123"}
    )
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_login_rejects_missing_password(client):
    response = client.post("/api/auth/login", json={"email": "asha@example.com"})
    assert response.status_code == 422