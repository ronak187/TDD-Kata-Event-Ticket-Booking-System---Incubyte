from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.core.errors import DuplicateEventCode, EventHasBookings
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository

START = datetime(2040, 5, 1, 18, tzinfo=timezone.utc)


def build_event(**overrides) -> Event:
    data = dict(
        code="EVT-1", name="n", venue="v", category="concert", starts_at=START,
        price=Decimal("10.00"), seats_available=5,
    )
    data.update(overrides)
    return Event(**data)


@pytest.fixture
def repo(db_session):
    return EventRepository(db_session)


def test_negative_price_is_reported_as_an_integrity_error_not_a_duplicate_code(repo):
    with pytest.raises(IntegrityError):
        repo.add(build_event(price=Decimal("-1")))


def test_negative_seats_is_reported_as_an_integrity_error_not_a_duplicate_code(repo):
    with pytest.raises(IntegrityError):
        repo.add(build_event(seats_available=-1))


def test_end_before_start_is_reported_as_an_integrity_error_not_a_duplicate_code(repo):
    with pytest.raises(IntegrityError):
        repo.add(build_event(ends_at=START - timedelta(hours=1)))


def test_session_stays_usable_after_a_constraint_violation(repo):
    with pytest.raises(IntegrityError):
        repo.add(build_event(price=Decimal("-1")))
    assert repo.add(build_event(code="EVT-2")).id is not None


def test_a_real_duplicate_code_is_still_reported_as_a_duplicate_code(repo):
    repo.add(build_event(code="SAME"))
    with pytest.raises(DuplicateEventCode):
        repo.add(build_event(code="SAME"))


def test_deleting_an_event_with_bookings_is_still_reported_as_event_has_bookings(
    repo, db_session, make_user
):
    event = repo.add(build_event())
    BookingRepository(db_session).add(Booking(
        user_id=make_user().id, event_id=event.id, tickets=1,
        total_price=Decimal("10.00"), status=BookingStatus.CONFIRMED,
    ))
    with pytest.raises(EventHasBookings):
        repo.delete(event)