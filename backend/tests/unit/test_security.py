import jwt
import pytest
from datetime import datetime, timedelta, timezone

from app.core.config import settings
from app.core.errors import InvalidToken
from app.core.security import (
    ALGORITHM,
    create_access_token,
    decode_access_token,
    hash_password,
    verify_password,
)


def test_hash_password_does_not_store_plain_text():
    hashed = hash_password("StrongPass123")
    assert hashed != "StrongPass123"
    assert "StrongPass123" not in hashed


def test_hash_password_uses_a_salt_so_hashes_differ():
    assert hash_password("StrongPass123") != hash_password("StrongPass123")


def test_verify_password_accepts_correct_password():
    assert verify_password("StrongPass123", hash_password("StrongPass123")) is True


def test_verify_password_rejects_wrong_password():
    assert verify_password("WrongPass123", hash_password("StrongPass123")) is False


def test_access_token_round_trip_carries_user_id_and_role():
    token = create_access_token(user_id=7, role="admin")
    payload = decode_access_token(token)
    assert payload["sub"] == "7"
    assert payload["role"] == "admin"


def test_access_token_has_an_expiry_in_the_future():
    payload = decode_access_token(create_access_token(1, "user"))
    assert payload["exp"] > datetime.now(timezone.utc).timestamp()


def test_decode_rejects_expired_token():
    expired = jwt.encode(
        {"sub": "1", "role": "user", "exp": datetime.now(timezone.utc) - timedelta(minutes=1)},
        settings.jwt_secret,
        algorithm=ALGORITHM,
    )
    with pytest.raises(InvalidToken):
        decode_access_token(expired)


def test_decode_rejects_token_signed_with_another_secret():
    forged = jwt.encode(
        {"sub": "1", "role": "admin", "exp": datetime.now(timezone.utc) + timedelta(minutes=5)},
        "some-other-secret-that-is-long-enough-123",
        algorithm=ALGORITHM,
    )
    with pytest.raises(InvalidToken):
        decode_access_token(forged)


def test_decode_rejects_garbage_token():
    with pytest.raises(InvalidToken):
        decode_access_token("not-a-jwt")