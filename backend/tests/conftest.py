import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

import app.models  # noqa: F401  (registers every model on Base.metadata)
from app.core.config import settings
from app.core.database import Base, get_db
from main import app

engine = create_engine(settings.test_database_url, pool_pre_ping=True)
TestingSession = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    """Build the schema once on the test database, drop it when the run ends."""
    Base.metadata.drop_all(engine)  # clears leftovers from a crashed earlier run
    Base.metadata.create_all(engine)
    yield
    Base.metadata.drop_all(engine)


@pytest.fixture
def db_session():
    """One session per test, wrapped in a transaction that is rolled back.

    The service/repository code calls commit(); with a savepoint those commits
    stay inside the outer transaction, so each test starts with empty tables.
    """
    connection = engine.connect()
    transaction = connection.begin()
    session = TestingSession(bind=connection, join_transaction_mode="create_savepoint")
    yield session
    session.close()
    transaction.rollback()
    connection.close()


@pytest.fixture
def client(db_session):
    """TestClient whose requests use the rolled-back test session."""
    app.dependency_overrides[get_db] = lambda: db_session
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()
    
from datetime import datetime, timedelta, timezone
from decimal import Decimal
from itertools import count

from app.core.security import create_access_token
from app.models.event import Event
from app.models.user import User, UserRole

_ids = count(1)


@pytest.fixture
def make_user(db_session):
    """Factory: committed user (the commit only releases the test's savepoint)."""
    def _make(role=UserRole.USER):
        n = next(_ids)
        user = User(
            name=f"User {n}", email=f"user{n}@example.com",
            password_hash="not-a-real-hash", role=role,
        )
        db_session.add(user)
        db_session.commit()
        return user
    return _make


@pytest.fixture
def make_event(db_session):
    """Factory: upcoming event by default (30 days ahead, 10 seats, price 500.00)."""
    def _make(**overrides):
        n = next(_ids)
        data = dict(
            code=f"EVT-{n}", name="Rock Night", venue="City Arena", category="concert",
            starts_at=datetime.now(timezone.utc) + timedelta(days=30),
            price=Decimal("500.00"), seats_available=10,
        )
        data.update(overrides)
        event = Event(**data)
        db_session.add(event)
        db_session.commit()
        return event
    return _make


@pytest.fixture
def auth_headers():
    def _headers(user):
        return {"Authorization": f"Bearer {create_access_token(user.id, user.role.value)}"}
    return _headers