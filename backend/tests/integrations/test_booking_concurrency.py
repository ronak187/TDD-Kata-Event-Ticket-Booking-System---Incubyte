import threading
import uuid
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy import create_engine, delete, func, select
from sqlalchemy.orm import sessionmaker

from app.core.config import settings
from app.core.errors import BookingAlreadyCancelled, DomainError, InsufficientSeats
from app.models.booking import Booking
from app.models.event import Event
from app.models.user import User
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository
from app.services.booking_service import BookingService

engine = create_engine(settings.test_database_url, pool_size=15, max_overflow=5)
Session = sessionmaker(bind=engine, expire_on_commit=False)


@pytest.fixture(scope="module", autouse=True)
def dispose_engine():
    yield
    engine.dispose()


@pytest.fixture
def seed():
    """Factory that COMMITS an event and a user, and deletes them afterwards."""
    created = []

    def _seed(seats: int):
        tag = uuid.uuid4().hex[:8]
        with Session() as db:
            user = User(name="Concurrent", email=f"conc-{tag}@example.com", password_hash="x")
            event = Event(
                code=f"CONC-{tag.upper()}", name="Concurrency", venue="Lab", category="concert",
                starts_at=datetime.now(timezone.utc) + timedelta(days=30),
                price=Decimal("100.00"), seats_available=seats,
            )
            db.add_all([user, event])
            db.commit()
            created.append((user.id, event.id))
            return user.id, event.id

    yield _seed

    with Session() as db:
        for user_id, event_id in created:
            db.execute(delete(Booking).where(Booking.event_id == event_id))
            db.execute(delete(Event).where(Event.id == event_id))
            db.execute(delete(User).where(User.id == user_id))
        db.commit()


def attempt(action, barrier):
    """Run one request in its own session; all threads start together via the barrier."""
    with Session() as db:
        service = BookingService(BookingRepository(db), EventRepository(db))
        barrier.wait(timeout=10)
        try:
            return action(service)
        except DomainError as error:
            return error


def run_concurrently(action, workers):
    barrier = threading.Barrier(workers)
    with ThreadPoolExecutor(max_workers=workers) as pool:
        futures = [pool.submit(attempt, action, barrier) for _ in range(workers)]
        return [future.result(timeout=30) for future in futures]


def seats_left(event_id):
    with Session() as db:
        return db.scalar(select(Event.seats_available).where(Event.id == event_id))


def booking_count(event_id):
    with Session() as db:
        return db.scalar(select(func.count()).select_from(Booking).where(Booking.event_id == event_id))


def test_simultaneous_bookings_never_oversell_the_last_seats(seed):
    user_id, event_id = seed(seats=5)
    results = run_concurrently(lambda s: s.book(user_id, event_id, 1), workers=12)

    successes = [r for r in results if isinstance(r, Booking)]
    failures = [r for r in results if isinstance(r, DomainError)]
    assert len(successes) == 5
    assert len(failures) == 7
    assert all(isinstance(f, InsufficientSeats) for f in failures)
    assert seats_left(event_id) == 0
    assert booking_count(event_id) == 5


def test_simultaneous_multi_ticket_bookings_stay_within_capacity(seed):
    user_id, event_id = seed(seats=10)
    results = run_concurrently(lambda s: s.book(user_id, event_id, 3), workers=6)

    successes = [r for r in results if isinstance(r, Booking)]
    assert len(successes) == 3  # 3 x 3 = 9 seats; a 4th booking would need 12 > 10
    assert seats_left(event_id) == 10 - 3 * len(successes)
    assert seats_left(event_id) >= 0
    assert booking_count(event_id) == 3


def test_simultaneous_cancellations_return_the_seats_only_once(seed):
    user_id, event_id = seed(seats=10)
    with Session() as db:
        service = BookingService(BookingRepository(db), EventRepository(db))
        booking_id = service.book(user_id, event_id, 2).id
    assert seats_left(event_id) == 8

    results = run_concurrently(lambda s: s.cancel(user_id, booking_id), workers=4)

    successes = [r for r in results if isinstance(r, Booking)]
    failures = [r for r in results if isinstance(r, DomainError)]
    assert len(successes) == 1
    assert all(isinstance(f, BookingAlreadyCancelled) for f in failures)
    assert seats_left(event_id) == 10  # not 12, 14 or 16