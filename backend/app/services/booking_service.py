from datetime import datetime, timezone
from typing import Callable

from app.core.errors import (
    BookingAlreadyCancelled, BookingNotFound, CancellationWindowClosed, EventAlreadyStarted,
    EventNotFound, Forbidden, InsufficientSeats, InvalidTicketCount,
)
from app.models.booking import Booking, BookingStatus
from app.repositories.booking_repo import BookingRepository
from app.repositories.event_repo import EventRepository


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class BookingService:
    """Booking and cancellation rules. No FastAPI imports; the clock is injectable."""

    def __init__(
        self, bookings: BookingRepository, events: EventRepository,
        clock: Callable[[], datetime] = _utc_now,
    ):
        self.bookings = bookings
        self.events = events
        self._clock = clock

    def book(self, user_id: int, event_id: int, tickets: int) -> Booking:
        # Validate first: an invalid request must never touch seats_available.
        if isinstance(tickets, bool) or not isinstance(tickets, int) or tickets < 1:
            raise InvalidTicketCount()

        now = self._clock()
        event = self.events.get(event_id)
        if event is None:
            raise EventNotFound()
        if event.starts_at <= now:
            raise EventAlreadyStarted()

        price = self.events.reserve_seats(event_id, tickets, now)
        if price is None:
            raise self._reservation_failure(event_id, now)

        booking = Booking(
            user_id=user_id,
            event_id=event_id,
            tickets=tickets,
            total_price=price * tickets,
            status=BookingStatus.CONFIRMED,
            booked_at=now,
        )
        return self.bookings.add(booking)

    def cancel(self, user_id: int, booking_id: int) -> Booking:
        booking = self.bookings.get_for_update(booking_id)
        if booking is None:
            raise BookingNotFound()
        if booking.user_id != user_id:  # checked before status, so nothing leaks about others
            raise Forbidden("You can only cancel your own bookings")
        if booking.status == BookingStatus.CANCELLED:
            raise BookingAlreadyCancelled()

        now = self._clock()
        if booking.event.starts_at <= now:
            raise CancellationWindowClosed()

        booking.status = BookingStatus.CANCELLED
        booking.cancelled_at = now
        self.events.release_seats(booking.event_id, booking.tickets)
        return self.bookings.save(booking)  # commits the status change and the seats together

    def my_bookings(self, user_id: int) -> list[Booking]:
        return self.bookings.list_for_user(user_id)

    def is_cancellable(self, booking: Booking) -> bool:
        """Lets the UI show the Cancel button only when cancelling would succeed."""
        return booking.status == BookingStatus.CONFIRMED and booking.event.starts_at > self._clock()

    def _reservation_failure(self, event_id: int, now: datetime) -> Exception:
        """The atomic reserve failed; re-read the event to report the real reason."""
        event = self.events.get(event_id, refresh=True)
        if event is None:
            return EventNotFound()
        if event.starts_at <= now:
            return EventAlreadyStarted()
        return InsufficientSeats(event.seats_available)