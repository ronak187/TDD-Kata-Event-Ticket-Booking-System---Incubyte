from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlalchemy.exc import IntegrityError

from app.core.errors import EventHasBookings
from app.models.booking import Booking, BookingStatus
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository


@pytest.fixture
def now():
    return datetime.now(timezone.utc)


@pytest.fixture
def events(db_session):
    return EventRepository(db_session)


@pytest.fixture
def bookings(db_session):
    return BookingRepository(db_session)


def new_booking(user, event, tickets=1, **extra):
    return Booking(
        user_id=user.id, event_id=event.id, tickets=tickets,
        total_price=event.price * tickets, status=BookingStatus.CONFIRMED, **extra,
    )


# ---------------------------------------------------------------- reserve_seats


def test_reserve_seats_decrements_and_returns_the_price(events, make_event, now):
    event = make_event(seats_available=10, price=Decimal("499.50"))
    assert events.reserve_seats(event.id, 3, now) == Decimal("499.50")
    assert event.seats_available == 7


def test_reserve_seats_allows_taking_exactly_all_remaining_seats(events, make_event, now):
    event = make_event(seats_available=4)
    assert events.reserve_seats(event.id, 4, now) is not None
    assert event.seats_available == 0


def test_reserve_seats_refuses_more_than_available_and_changes_nothing(events, make_event, now):
    event = make_event(seats_available=4)
    assert events.reserve_seats(event.id, 5, now) is None
    assert event.seats_available == 4


def test_reserve_seats_refuses_an_event_that_already_started(events, make_event, now):
    event = make_event(starts_at=now - timedelta(days=1), seats_available=10)
    assert events.reserve_seats(event.id, 1, now) is None
    assert event.seats_available == 10


def test_reserve_seats_refuses_an_event_starting_exactly_now(events, make_event, now):
    event = make_event(starts_at=now, seats_available=10)
    assert events.reserve_seats(event.id, 1, now) is None


def test_reserve_seats_returns_none_for_unknown_event(events, now):
    assert events.reserve_seats(999999, 1, now) is None


def test_reserve_seats_is_not_committed_until_the_caller_commits(
    events, make_event, db_session, now
):
    event = make_event(seats_available=10)
    events.reserve_seats(event.id, 3, now)
    db_session.rollback()
    db_session.refresh(event)
    assert event.seats_available == 10


# ---------------------------------------------------------------- release / add seats


def test_release_seats_returns_seats(events, make_event):
    event = make_event(seats_available=7)
    events.release_seats(event.id, 3)
    assert event.seats_available == 10


def test_add_seats_increases_and_returns_the_updated_event(events, make_event):
    event = make_event(seats_available=5)
    updated = events.add_seats(event.id, 50)
    assert updated.seats_available == 55


def test_add_seats_returns_none_for_unknown_event(events):
    assert events.add_seats(999999, 10) is None


# ---------------------------------------------------------------- bookings + atomicity


def test_add_booking_persists_with_id_and_booking_time(bookings, make_user, make_event):
    booking = bookings.add(new_booking(make_user(), make_event()))
    assert booking.id is not None
    assert booking.booked_at is not None
    assert booking.status == BookingStatus.CONFIRMED


def test_failed_booking_insert_rolls_back_the_seat_reservation(
    events, bookings, make_user, make_event, db_session, now
):
    """Seats and booking are one transaction: if the insert fails, seats come back."""
    user, event = make_user(), make_event(seats_available=10)
    assert events.reserve_seats(event.id, 3, now) is not None
    with pytest.raises(IntegrityError):
        bookings.add(new_booking(user, event, tickets=0))  # violates tickets >= 1
    db_session.refresh(event)
    assert event.seats_available == 10


def test_get_for_update_returns_the_booking_with_its_event(bookings, make_user, make_event):
    event = make_event()
    saved = bookings.add(new_booking(make_user(), event))
    found = bookings.get_for_update(saved.id)
    assert found.id == saved.id
    assert found.event.id == event.id


def test_get_for_update_returns_none_for_unknown_booking(bookings):
    assert bookings.get_for_update(999999) is None


def test_list_for_user_returns_only_that_users_bookings_newest_first(
    bookings, make_user, make_event, now
):
    alice, bob, event = make_user(), make_user(), make_event()
    oldest = bookings.add(new_booking(alice, event, booked_at=now - timedelta(hours=2)))
    newest = bookings.add(new_booking(alice, event, booked_at=now - timedelta(hours=1)))
    bookings.add(new_booking(bob, event))
    assert [b.id for b in bookings.list_for_user(alice.id)] == [newest.id, oldest.id]


def test_list_for_user_is_empty_without_bookings(bookings, make_user):
    assert bookings.list_for_user(make_user().id) == []


# ---------------------------------------------------------------- event deletion with bookings


def test_deleting_an_event_that_has_bookings_is_refused(
    events, bookings, make_user, make_event
):
    event = make_event()
    bookings.add(new_booking(make_user(), event))
    with pytest.raises(EventHasBookings):
        events.delete(event)
    assert events.get(event.id) is not None


def test_deleting_an_event_without_bookings_works(events, make_event):
    event = make_event()
    events.delete(event)
    assert events.get(event.id) is None