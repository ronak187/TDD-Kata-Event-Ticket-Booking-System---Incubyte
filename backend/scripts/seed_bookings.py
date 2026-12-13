"""Creates demo users and backdated bookings so the admin charts have something to show.

Run after seed_events. Demo data only: it writes bookings directly, with past booking
dates, which the real API never does. Safe to run again (it skips if demo bookings exist).
"""
import random
from datetime import datetime, timedelta, timezone

from sqlalchemy import func, select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.booking import Booking, BookingStatus
from app.models.event import Event
from app.models.user import User

DEMO_USERS = 8
DAYS = 45


def main() -> None:
    rng = random.Random(7)  # fixed seed: the same demo data every time
    now = datetime.now(timezone.utc)

    with SessionLocal() as db:
        users = []
        for number in range(1, DEMO_USERS + 1):
            email = f"demo{number}@example.com"
            user = db.scalar(select(User).where(User.email == email))
            if user is None:
                user = User(name=f"Demo User {number}", email=email, password_hash=hash_password("DemoPass123"))
                db.add(user)
                db.flush()
            users.append(user)

        already = db.scalar(select(func.count()).select_from(Booking).where(Booking.user_id.in_([u.id for u in users])))
        if already:
            print("Demo bookings already exist; nothing to do.")
            return

        events = list(db.scalars(select(Event).where(Event.starts_at > now)))
        if not events:
            print("No upcoming events. Run `python -m scripts.seed_events` first.")
            return

        created = 0
        for days_ago in range(DAYS, -1, -1):
            for _ in range(rng.randint(0, 4)):
                event = rng.choice(events)
                tickets = rng.randint(1, 4)
                if event.seats_available < tickets:
                    continue
                booked_at = (now - timedelta(days=days_ago)).replace(
                    hour=rng.randint(8, 22), minute=rng.randint(0, 59), second=0, microsecond=0
                )
                if booked_at > now:
                    continue
                cancelled = rng.random() < 0.12
                db.add(Booking(
                    user_id=rng.choice(users).id, event_id=event.id, tickets=tickets,
                    total_price=event.price * tickets,
                    status=BookingStatus.CANCELLED if cancelled else BookingStatus.CONFIRMED,
                    booked_at=booked_at,
                    cancelled_at=booked_at + timedelta(hours=rng.randint(1, 48)) if cancelled else None,
                ))
                if not cancelled:
                    event.seats_available -= tickets  # keep seat counts consistent with bookings
                created += 1
        db.commit()
    print(f"Added {created} demo booking(s) for {DEMO_USERS} demo users.")


if __name__ == "__main__":
    main()