from dataclasses import dataclass
from datetime import datetime
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.core.errors import DuplicateEventCode
from app.models.event import Event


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

    def get(self, event_id: int) -> Event | None:
        return self.db.get(Event, event_id)

    def get_by_code(self, code: str) -> Event | None:
        return self.db.scalar(select(Event).where(Event.code == code))

    def add(self, event: Event) -> Event:
        self.db.add(event)
        return self._commit(event)

    def save(self, event: Event) -> Event:
        return self._commit(event)

    def delete(self, event: Event) -> None:
        self.db.delete(event)
        self.db.commit()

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

    def _commit(self, event: Event) -> Event:
        try:
            self.db.commit()
        except IntegrityError:
            # Two requests used the same code at the same moment; the UNIQUE
            # constraint is the source of truth, the service check is just a fast path.
            self.db.rollback()
            raise DuplicateEventCode()
        self.db.refresh(event)
        return event