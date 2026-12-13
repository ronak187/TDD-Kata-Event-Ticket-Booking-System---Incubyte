from dataclasses import dataclass
from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, cast, func, select
from sqlalchemy.orm import Session

from app.models.booking import Booking, BookingStatus
from app.models.event import Event

_CONFIRMED = Booking.status == BookingStatus.CONFIRMED


@dataclass(frozen=True)
class BookingTotals:
    confirmed_bookings: int
    tickets_sold: int
    revenue: Decimal
    cancelled_bookings: int


@dataclass(frozen=True)
class EventTotals:
    upcoming_events: int
    seats_available: int
    sold_out_events: int


@dataclass(frozen=True)
class DailyRow:
    day: date
    bookings: int
    tickets: int
    revenue: Decimal


@dataclass(frozen=True)
class TopEventRow:
    id: int
    code: str
    name: str
    category: str
    tickets_sold: int
    revenue: Decimal


@dataclass(frozen=True)
class CategoryRow:
    category: str
    revenue: Decimal
    tickets: int


@dataclass(frozen=True)
class CapacityRow:
    id: int
    code: str
    name: str
    category: str
    starts_at: datetime
    tickets_sold: int
    seats_available: int


class StatsRepository:
    """Read-only aggregate queries for the admin dashboard."""

    def __init__(self, db: Session):
        self.db = db

    def booking_totals(self) -> BookingTotals:
        row = self.db.execute(
            select(
                func.count().filter(_CONFIRMED),
                func.coalesce(func.sum(Booking.tickets).filter(_CONFIRMED), 0),
                func.coalesce(func.sum(Booking.total_price).filter(_CONFIRMED), 0),
                func.count().filter(Booking.status == BookingStatus.CANCELLED),
            ).select_from(Booking)
        ).one()
        return BookingTotals(*row)

    def event_totals(self, now: datetime) -> EventTotals:
        row = self.db.execute(
            select(
                func.count(),
                func.coalesce(func.sum(Event.seats_available), 0),
                func.count().filter(Event.seats_available == 0),
            )
            .select_from(Event)
            .where(Event.starts_at > now)
        ).one()
        return EventTotals(*row)

    def daily_bookings(self, since: datetime) -> list[DailyRow]:
        """Confirmed bookings grouped by their UTC booking date."""
        day = cast(func.timezone("UTC", Booking.booked_at), Date).label("day")
        rows = self.db.execute(
            select(day, func.count(), func.sum(Booking.tickets), func.sum(Booking.total_price))
            .where(_CONFIRMED, Booking.booked_at >= since)
            .group_by(day)
            .order_by(day)
        )
        return [DailyRow(*row) for row in rows]

    def top_events(self, limit: int) -> list[TopEventRow]:
        sold = func.sum(Booking.tickets).label("tickets_sold")
        revenue = func.sum(Booking.total_price).label("revenue")
        rows = self.db.execute(
            select(Event.id, Event.code, Event.name, Event.category, sold, revenue)
            .join(Booking, Booking.event_id == Event.id)
            .where(_CONFIRMED)
            .group_by(Event.id)
            .order_by(sold.desc(), Event.id)
            .limit(limit)
        )
        return [TopEventRow(*row) for row in rows]

    def revenue_by_category(self) -> list[CategoryRow]:
        revenue = func.sum(Booking.total_price).label("revenue")
        rows = self.db.execute(
            select(Event.category, revenue, func.sum(Booking.tickets))
            .join(Booking, Booking.event_id == Event.id)
            .where(_CONFIRMED)
            .group_by(Event.category)
            .order_by(revenue.desc(), Event.category)
        )
        return [CategoryRow(*row) for row in rows]

    def upcoming_capacity(self, now: datetime) -> list[CapacityRow]:
        sold = (
            select(Booking.event_id, func.sum(Booking.tickets).label("sold"))
            .where(_CONFIRMED)
            .group_by(Booking.event_id)
            .subquery()
        )
        rows = self.db.execute(
            select(
                Event.id, Event.code, Event.name, Event.category, Event.starts_at,
                func.coalesce(sold.c.sold, 0), Event.seats_available,
            )
            .outerjoin(sold, sold.c.event_id == Event.id)
            .where(Event.starts_at > now)
            .order_by(Event.starts_at)
        )
        return [CapacityRow(*row) for row in rows]