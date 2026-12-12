from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.booking import Booking


class BookingRepository:
    """The only place that talks to the DB for bookings."""

    def __init__(self, db: Session):
        self.db = db

    def add(self, booking: Booking) -> Booking:
        self.db.add(booking)
        return self._commit(booking)

    def save(self, booking: Booking) -> Booking:
        return self._commit(booking)

    def get_for_update(self, booking_id: int) -> Booking | None:
        """Fetch and row-lock a booking. A second concurrent cancel waits here, then sees
        status=cancelled, so seats can never be returned twice."""
        stmt = (
            select(Booking)
            .where(Booking.id == booking_id)
            .with_for_update(of=Booking)
            .execution_options(populate_existing=True)
        )
        return self.db.scalar(stmt)

    def list_for_user(self, user_id: int) -> list[Booking]:
        stmt = (
            select(Booking)
            .where(Booking.user_id == user_id)
            .order_by(Booking.booked_at.desc(), Booking.id.desc())
        )
        return list(self.db.scalars(stmt))

    def _commit(self, booking: Booking) -> Booking:
        # This commit also persists the pending seat UPDATE done through EventRepository
        # (same session), so booking + seats succeed or fail together.
        try:
            self.db.commit()
        except Exception:
            self.db.rollback()
            raise
        self.db.refresh(booking)
        return booking