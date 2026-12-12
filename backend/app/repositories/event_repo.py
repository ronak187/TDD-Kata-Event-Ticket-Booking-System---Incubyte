from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from sqlalchemy import select, update
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DuplicateEventCode, EventHasBookings
from app.models.event import Event

UNIQUE_VIOLATION = "23505"
FOREIGN_KEY_VIOLATION = "23503"


def _sqlstate(error: IntegrityError) -> str | None:
    return getattr(error.orig, "sqlstate", None)

@dataclass
class EventFilters:
    name: str | None = None
    venue: str | None = None
    category: str | None = None
    starts_from: datetime | None = None   # inclusive
    starts_before: datetime | None = None  # exclusive
    min_price: Decimal | None = None
    max_price: Decimal | None = None


def _contains(column, text: str):
    """Case-insensitive 'contains' that treats % and _ in user input literally."""
    escaped = text.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")
    return column.ilike(f"%{escaped}%", escape="\\")


class EventRepository:
    """The only place that talks to the DB for events."""

    def __init__(self, db: Session):
        self.db = db

    def get(self, event_id: int, *, refresh: bool = False) -> Event | None:
        # refresh=True re-reads the row instead of trusting the session's cached copy.
        return self.db.get(Event, event_id, populate_existing=refresh)

    def get_by_code(self, code: str) -> Event | None:
        return self.db.scalar(select(Event).where(Event.code == code))

    def add(self, event: Event) -> Event:
        self.db.add(event)
        return self._commit(event)

    def save(self, event: Event) -> Event:
        return self._commit(event)

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        try:
            self.db.commit()
        except IntegrityError as error:
            self.db.rollback()
            if _sqlstate(error) == FOREIGN_KEY_VIOLATION:  # bookings.event_id (RESTRICT)
                raise EventHasBookings() from error
            raise

    def _commit(self, event: Event) -> Event:
        try:
            self.db.commit()
        except IntegrityError as error:
            self.db.rollback()
            # Only a UNIQUE violation means "duplicate code". CHECK or NOT NULL failures
            # are bugs elsewhere and must surface as such, not as a misleading 409.
            if _sqlstate(error) == UNIQUE_VIOLATION:
                raise DuplicateEventCode() from error
            raise
        self.db.refresh(event)
        return event

    def list_upcoming(self, now: datetime) -> list[Event]:
        stmt = select(Event).where(Event.starts_at > now).order_by(Event.starts_at, Event.id)
        return list(self.db.scalars(stmt))

    def search(self, filters: EventFilters, now: datetime) -> list[Event]:
        stmt = select(Event).where(Event.starts_at > now)
        if filters.name:
            stmt = stmt.where(_contains(Event.name, filters.name))
        if filters.venue:
            stmt = stmt.where(_contains(Event.venue, filters.venue))
        if filters.category:
            stmt = stmt.where(Event.category == filters.category)
        if filters.starts_from is not None:
            stmt = stmt.where(Event.starts_at >= filters.starts_from)
        if filters.starts_before is not None:
            stmt = stmt.where(Event.starts_at < filters.starts_before)
        if filters.min_price is not None:
            stmt = stmt.where(Event.price >= filters.min_price)
        if filters.max_price is not None:
            stmt = stmt.where(Event.price <= filters.max_price)
        return list(self.db.scalars(stmt.order_by(Event.starts_at, Event.id)))
    
    
    ## For Bookings
    
    def reserve_seats(self, event_id: int, tickets: int, now: datetime) -> Decimal | None:
        """Atomically take seats. NOT committed: the caller commits together with the booking.

        One UPDATE checks availability AND start time AND decrements, so two people
        racing for the last seats can't both succeed. Returns the ticket price read in
        the same statement (the price snapshot), or None if nothing was reserved.
        """
        stmt = (
            update(Event)
            .where(Event.id == event_id, Event.seats_available >= tickets, Event.starts_at > now)
            .values(seats_available=Event.seats_available - tickets)
            .returning(Event.price)
            .execution_options(synchronize_session=False)
        )
        price = self.db.execute(stmt).scalar_one_or_none()
        if price is not None:
            self._refresh(event_id)
        return price

    def release_seats(self, event_id: int, tickets: int) -> None:
        """Atomically return seats (cancellation). NOT committed, same as reserve_seats."""
        self.db.execute(
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + tickets)
            .execution_options(synchronize_session=False)
        )
        self._refresh(event_id)

    def add_seats(self, event_id: int, seats: int) -> Event | None:
        """Atomically add seats and commit. Returns the updated event, or None if not found."""
        updated_id = self.db.execute(
            update(Event)
            .where(Event.id == event_id)
            .values(seats_available=Event.seats_available + seats)
            .returning(Event.id)
            .execution_options(synchronize_session=False)
        ).scalar_one_or_none()
        if updated_id is None:
            return None
        self.db.commit()
        self._refresh(event_id)
        return self.db.get(Event, event_id)

    def _refresh(self, event_id: int) -> None:
        """Bulk UPDATEs bypass the ORM, so reload the cached object to avoid stale seats."""
        event = self.db.get(Event, event_id)
        if event is not None:
            self.db.refresh(event)    