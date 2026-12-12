from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from typing import Callable

from app.core.errors import (
    DuplicateEventCode, EventNotFound, InvalidEventDates, InvalidSearchFilter, InvalidSeatCount
)
from app.models.event import Event
from app.repositories.event_repo import EventFilters, EventRepository


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


class EventService:
    """Business rules for events. No FastAPI imports; the clock is injectable for tests."""

    def __init__(self, events: EventRepository, clock: Callable[[], datetime] = _utc_now):
        self.events = events
        self._clock = clock

    def create_event(
        self, *, code: str, name: str, venue: str, category: str,
        starts_at: datetime, price: Decimal, seats_available: int,
        ends_at: datetime | None = None,
    ) -> Event:
        self._check_dates(starts_at, ends_at)
        code = code.strip().upper()
        
        if self.events.get_by_code(code):
            raise DuplicateEventCode()
        event = Event(
            code=code, name=name.strip(), venue=venue.strip(),
            category=category.strip().lower(), starts_at=starts_at, ends_at=ends_at,
            price=price, seats_available=seats_available,
        )
        return self.events.add(event)

    def update_event(self, event_id: int, changes: dict) -> Event:
        event = self._get_or_raise(event_id)
        if "code" in changes:
            changes["code"] = changes["code"].strip().upper()
            existing = self.events.get_by_code(changes["code"])
            # Keeping your own code is fine; taking someone else's is not.
            if existing and existing.id != event.id:
                raise DuplicateEventCode()
        
        new_start = changes.get("starts_at", event.starts_at)
        new_end = changes["ends_at"] if "ends_at" in changes else event.ends_at
        self._check_dates(new_start, new_end)
        for field, value in changes.items():
            setattr(event, field, value)
        return self.events.save(event)

    def delete_event(self, event_id: int) -> None:
        self.events.delete(self._get_or_raise(event_id))

    def list_upcoming(self) -> list[Event]:
        return self.events.list_upcoming(self._clock())

    def search(
        self, *, name: str | None = None, venue: str | None = None,
        category: str | None = None, date_from: date | None = None,
        date_to: date | None = None, min_price: Decimal | None = None,
        max_price: Decimal | None = None,
    ) -> list[Event]:
        if date_from and date_to and date_from > date_to:
            raise InvalidSearchFilter("date_from must not be after date_to")
        if min_price is not None and max_price is not None and min_price > max_price:
            raise InvalidSearchFilter("min_price must not be greater than max_price")

        filters = EventFilters(
            name=(name or "").strip() or None,
            venue=(venue or "").strip() or None,
            category=(category or "").strip().lower() or None,
            # Date filters are whole UTC days, and date_to is inclusive.
            starts_from=datetime.combine(date_from, time.min, tzinfo=timezone.utc) if date_from else None,
            starts_before=(
                datetime.combine(date_to + timedelta(days=1), time.min, tzinfo=timezone.utc)
                if date_to else None
            ),
            min_price=min_price,
            max_price=max_price,
        )
        return self.events.search(filters, self._clock())

    def _get_or_raise(self, event_id: int) -> Event:
        event = self.events.get(event_id)
        if event is None:
            raise EventNotFound()
        return event
    
    
    def add_seats(self, event_id: int, seats: int) -> Event:
        if isinstance(seats, bool) or not isinstance(seats, int) or seats < 1:
            raise InvalidSeatCount()
        event = self.events.add_seats(event_id, seats)
        if event is None:
            raise EventNotFound()
        return event
    
    @staticmethod
    def _check_dates(starts_at: datetime, ends_at: datetime | None) -> None:
        if ends_at is not None and ends_at <= starts_at:
            raise InvalidEventDates()