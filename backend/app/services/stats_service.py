from datetime import datetime, time, timedelta, timezone
from typing import Callable

from app.repositories.stats_repo import StatsRepository

TOP_EVENTS_LIMIT = 6
CAPACITY_LIMIT = 8


def _utc_now() -> datetime:
    return datetime.now(timezone.utc)


def _money(value) -> float:
    return round(float(value), 2)


class StatsService:
    """Builds the admin dashboard numbers. The clock is injectable so tests can control "today"."""

    def __init__(self, stats: StatsRepository, clock: Callable[[], datetime] = _utc_now):
        self.stats = stats
        self._clock = clock

    def admin_stats(self, days: int) -> dict:
        now = self._clock()
        start_day = now.date() - timedelta(days=days - 1)  # `now` is UTC, so this is the UTC date
        since = datetime.combine(start_day, time.min, tzinfo=timezone.utc)

        bookings = self.stats.booking_totals()
        events = self.stats.event_totals(now)
        decided = bookings.confirmed_bookings + bookings.cancelled_bookings

        # One point per day, including days with no bookings, so the chart has no gaps.
        by_day = {row.day: row for row in self.stats.daily_bookings(since)}
        daily = []
        for offset in range(days):
            day = start_day + timedelta(days=offset)
            row = by_day.get(day)
            daily.append({
                "date": day,
                "bookings": row.bookings if row else 0,
                "tickets": row.tickets if row else 0,
                "revenue": _money(row.revenue) if row else 0.0,
            })

        capacity = []
        for event in self.stats.upcoming_capacity(now):
            total = event.tickets_sold + event.seats_available
            capacity.append({
                "id": event.id, "code": event.code, "name": event.name, "category": event.category,
                "starts_at": event.starts_at, "tickets_sold": event.tickets_sold,
                "seats_available": event.seats_available, "capacity": total,
                "fill_rate": round(event.tickets_sold / total, 4) if total else 0.0,
            })
        capacity.sort(key=lambda item: (-item["fill_rate"], item["starts_at"]))

        return {
            "generated_at": now,
            "days": days,
            "totals": {
                "revenue": _money(bookings.revenue),
                "tickets_sold": bookings.tickets_sold,
                "confirmed_bookings": bookings.confirmed_bookings,
                "cancelled_bookings": bookings.cancelled_bookings,
                "cancellation_rate": round(bookings.cancelled_bookings / decided, 4) if decided else 0.0,
                "upcoming_events": events.upcoming_events,
                "seats_available": events.seats_available,
                "sold_out_events": events.sold_out_events,
            },
            "daily": daily,
            "top_events": [
                {"id": e.id, "code": e.code, "name": e.name, "category": e.category, "tickets_sold": e.tickets_sold, "revenue": _money(e.revenue)}
                for e in self.stats.top_events(TOP_EVENTS_LIMIT)
            ],
            "revenue_by_category": [
                {"category": c.category, "revenue": _money(c.revenue), "tickets": c.tickets}
                for c in self.stats.revenue_by_category()
            ],
            "upcoming_capacity": capacity[:CAPACITY_LIMIT],
        }