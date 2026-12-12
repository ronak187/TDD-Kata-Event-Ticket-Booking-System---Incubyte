from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.core.errors import (
    BookingAlreadyCancelled, BookingNotFound, CancellationWindowClosed, EventAlreadyStarted,
    EventNotFound, Forbidden, InsufficientSeats, InvalidTicketCount,
)
from app.models.booking import BookingStatus
from app.models.event import Event
from app.services.booking_service import BookingService

FIXED_NOW = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)
EVENT_START = FIXED_NOW + timedelta(days=1)


class Clock:
    """Controllable 'now' so tests can move time forward."""

    def __init__(self, now):
        self.now = now

    def __call__(self):
        return self.now


class FakeEventRepository:
    """In-memory stand-in mirroring the atomic rules of the real reserve/release methods."""

    def __init__(self):
        self.events = {}

    def add(self, event):
        self.events[event.id] = event
        return event

    def get(self, event_id, *, refresh=False):
        return self.events.get(event_id)

    def reserve_seats(self, event_id, tickets, now):
        event = self.events.get(event_id)
        if event is None or event.seats_available < tickets or event.starts_at <= now:
            return None
        event.seats_available -= tickets
        return event.price

    def release_seats(self, event_id, tickets):
        self.events[event_id].seats_available += tickets


class FakeBookingRepository:
    def __init__(self, events):
        self.events = events
        self.bookings = []
        self._next_id = 1

    def add(self, booking):
        booking.id = self._next_id
        self._next_id += 1
        booking.event = self.events.events[booking.event_id]
        self.bookings.append(booking)
        return booking

    def save(self, booking):
        return booking

    def get_for_update(self, booking_id):
        return next((b for b in self.bookings if b.id == booking_id), None)

    def list_for_user(self, user_id):
        mine = [b for b in self.bookings if b.user_id == user_id]
        return sorted(mine, key=lambda b: (b.booked_at, b.id), reverse=True)


@pytest.fixture
def clock():
    return Clock(FIXED_NOW)


@pytest.fixture
def events():
    return FakeEventRepository()


@pytest.fixture
def bookings(events):
    return FakeBookingRepository(events)


@pytest.fixture
def service(bookings, events, clock):
    return BookingService(bookings, events, clock=clock)


@pytest.fixture
def event(events):
    return events.add(Event(
        id=1, code="EVT-1", name="Rock Night", venue="City Arena", category="concert",
        starts_at=EVENT_START, price=Decimal("500.00"), seats_available=10,
    ))


# ---------------------------------------------------------------- book: success


def test_book_stores_a_complete_booking_record(service, event, clock):
    booking = service.book(user_id=7, event_id=event.id, tickets=3)
    assert booking.id is not None
    assert booking.user_id == 7
    assert booking.event_id == event.id
    assert booking.tickets == 3
    assert booking.total_price == Decimal("1500.00")
    assert booking.status == BookingStatus.CONFIRMED
    assert booking.booked_at == FIXED_NOW


def test_book_decreases_seats_by_the_ticket_count(service, event):
    service.book(1, event.id, 4)
    assert event.seats_available == 6


def test_book_total_price_is_price_times_tickets(service, events):
    events.add(Event(
        id=2, code="EVT-2", name="x", venue="y", category="concert",
        starts_at=EVENT_START, price=Decimal("499.50"), seats_available=10,
    ))
    assert service.book(1, 2, 3).total_price == Decimal("1498.50")


def test_booking_total_keeps_the_price_from_booking_time(service, event):
    booking = service.book(1, event.id, 2)
    event.price = Decimal("10.00")  # admin changes the price afterwards
    assert booking.total_price == Decimal("1000.00")


def test_book_allows_taking_exactly_the_remaining_seats(service, event):
    service.book(1, event.id, 10)
    assert event.seats_available == 0


def test_book_allows_one_ticket(service, event):
    assert service.book(1, event.id, 1).tickets == 1


def test_booking_on_the_last_possible_moment_before_start_is_allowed(service, event, clock):
    clock.now = EVENT_START - timedelta(seconds=1)
    assert service.book(1, event.id, 1).status == BookingStatus.CONFIRMED


# ---------------------------------------------------------------- book: validation


@pytest.mark.parametrize("tickets", [0, -1, 1.5, "2", None, True, False])
def test_book_rejects_invalid_ticket_counts_and_leaves_seats_unchanged(
    service, event, bookings, tickets
):
    with pytest.raises(InvalidTicketCount):
        service.book(1, event.id, tickets)
    assert event.seats_available == 10
    assert bookings.bookings == []


def test_book_rejects_more_tickets_than_available(service, event, bookings):
    with pytest.raises(InsufficientSeats) as error:
        service.book(1, event.id, 11)
    assert "Only 10 seat(s) available" in str(error.value)
    assert event.seats_available == 10
    assert bookings.bookings == []


def test_book_reports_sold_out_when_no_seats_remain(service, event):
    service.book(1, event.id, 10)
    with pytest.raises(InsufficientSeats) as error:
        service.book(2, event.id, 1)
    assert "sold out" in str(error.value)
    assert error.value.available == 0


def test_book_rejects_unknown_event(service):
    with pytest.raises(EventNotFound):
        service.book(1, 999, 1)


def test_book_rejects_event_that_already_started(service, event, clock, bookings):
    clock.now = EVENT_START + timedelta(minutes=1)
    with pytest.raises(EventAlreadyStarted):
        service.book(1, event.id, 1)
    assert event.seats_available == 10
    assert bookings.bookings == []


def test_book_rejects_event_starting_exactly_now(service, event, clock):
    clock.now = EVENT_START
    with pytest.raises(EventAlreadyStarted):
        service.book(1, event.id, 1)


# -------------------------------------- book: the reservation lost a race (re-check reasons)


def test_if_reservation_loses_a_race_for_seats_it_reports_the_real_availability(
    service, event, events, monkeypatch
):
    def lost_race(*args):
        event.seats_available = 3  # someone else booked in between
        return None
    monkeypatch.setattr(events, "reserve_seats", lost_race)
    with pytest.raises(InsufficientSeats) as error:
        service.book(1, event.id, 5)
    assert error.value.available == 3


def test_if_event_starts_during_reservation_it_reports_event_started(
    service, event, events, monkeypatch
):
    def started_meanwhile(*args):
        event.starts_at = FIXED_NOW
        return None
    monkeypatch.setattr(events, "reserve_seats", started_meanwhile)
    with pytest.raises(EventAlreadyStarted):
        service.book(1, event.id, 1)


def test_if_event_is_deleted_during_reservation_it_reports_not_found(
    service, event, events, monkeypatch
):
    def deleted_meanwhile(*args):
        del events.events[event.id]
        return None
    monkeypatch.setattr(events, "reserve_seats", deleted_meanwhile)
    with pytest.raises(EventNotFound):
        service.book(1, event.id, 1)


# ---------------------------------------------------------------- cancel


def test_owner_can_cancel_and_seats_are_returned(service, event, clock):
    booking = service.book(1, event.id, 4)
    clock.now = FIXED_NOW + timedelta(hours=1)
    cancelled = service.cancel(1, booking.id)
    assert cancelled.status == BookingStatus.CANCELLED
    assert cancelled.cancelled_at == FIXED_NOW + timedelta(hours=1)
    assert event.seats_available == 10


def test_cancel_by_another_user_is_forbidden_and_changes_nothing(service, event):
    booking = service.book(1, event.id, 4)
    with pytest.raises(Forbidden):
        service.cancel(2, booking.id)
    assert booking.status == BookingStatus.CONFIRMED
    assert event.seats_available == 6


def test_cancel_unknown_booking_raises_not_found(service):
    with pytest.raises(BookingNotFound):
        service.cancel(1, 999)


def test_booking_cannot_be_cancelled_twice_and_seats_are_not_returned_twice(service, event):
    booking = service.book(1, event.id, 4)
    service.cancel(1, booking.id)
    with pytest.raises(BookingAlreadyCancelled):
        service.cancel(1, booking.id)
    assert event.seats_available == 10


def test_ownership_is_checked_before_status(service, event):
    """Another user must get 'forbidden', not learn that someone's booking was cancelled."""
    booking = service.book(1, event.id, 2)
    service.cancel(1, booking.id)
    with pytest.raises(Forbidden):
        service.cancel(2, booking.id)


def test_cancel_after_event_started_is_rejected(service, event, clock):
    booking = service.book(1, event.id, 4)
    clock.now = EVENT_START
    with pytest.raises(CancellationWindowClosed):
        service.cancel(1, booking.id)
    assert booking.status == BookingStatus.CONFIRMED
    assert event.seats_available == 6


def test_cancel_one_second_before_start_is_allowed(service, event, clock):
    booking = service.book(1, event.id, 4)
    clock.now = EVENT_START - timedelta(seconds=1)
    assert service.cancel(1, booking.id).status == BookingStatus.CANCELLED


def test_seats_from_a_cancelled_booking_can_be_booked_again(service, event):
    first = service.book(1, event.id, 10)
    service.cancel(1, first.id)
    assert service.book(2, event.id, 10).tickets == 10


# ---------------------------------------------------------------- my bookings / cancellable


def test_my_bookings_returns_only_the_users_bookings_newest_first(service, event, clock):
    first = service.book(1, event.id, 1)
    clock.now = FIXED_NOW + timedelta(minutes=5)
    second = service.book(1, event.id, 1)
    service.book(2, event.id, 1)  # someone else's
    assert service.my_bookings(1) == [second, first]


def test_my_bookings_is_empty_for_a_user_without_bookings(service, event):
    assert service.my_bookings(1) == []


def test_my_bookings_includes_cancelled_bookings(service, event):
    booking = service.book(1, event.id, 1)
    service.cancel(1, booking.id)
    assert service.my_bookings(1) == [booking]


def test_confirmed_booking_before_start_is_cancellable(service, event):
    assert service.is_cancellable(service.book(1, event.id, 1)) is True


def test_cancelled_booking_is_not_cancellable(service, event):
    booking = service.book(1, event.id, 1)
    service.cancel(1, booking.id)
    assert service.is_cancellable(booking) is False


def test_booking_for_a_started_event_is_not_cancellable(service, event, clock):
    booking = service.book(1, event.id, 1)
    clock.now = EVENT_START
    assert service.is_cancellable(booking) is False