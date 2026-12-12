"""Adds demo events so the UI has something to show. Safe to run more than once."""
from datetime import datetime, timedelta, timezone
from decimal import Decimal

from app.core.database import SessionLocal
from app.models.event import Event
from app.repositories.event_repo import EventRepository


def at(days: int, hour: int, minute: int = 0) -> datetime:
    day = datetime.now(timezone.utc) + timedelta(days=days)
    return day.replace(hour=hour, minute=minute, second=0, microsecond=0)


# code, name, venue, category, start, price, seats
DEMO = [
    ("NEON-LIVE", "Neon Skyline Live", "Skyline Arena", "concert", at(6, 14), "1499", 240),
    ("JAZZ-NIGHT", "Midnight Jazz Sessions", "The Blue Room", "concert", at(3, 15, 30), "799", 60),
    ("SYNTH-FEST", "Synthwave Open Air", "Lakeside Amphitheatre", "concert", at(21, 12), "2200", 1200),
    ("DEVCON-26", "DevCon Summit 2027", "Convention Centre", "conference", at(35, 3, 30), "4500", 800),
    ("AI-FORUM", "Applied AI Forum", "Grand Hall", "conference", at(12, 4), "2999", 150),
    ("FINAL-CUP", "City Cup Final", "National Stadium", "sports", at(9, 13), "950", 5000),
    ("MARATHON", "Sunrise Half Marathon", "Riverfront Park", "sports", at(18, 0, 30), "0", 400),
    ("HAMLET", "Hamlet: A Modern Staging", "Royal Playhouse", "theatre", at(5, 14), "1200", 8),
    ("COMEDY-IN", "Stand-up Showcase", "Laugh Lounge", "theatre", at(2, 15), "600", 3),
    ("SOLD-OUT", "Opening Night Gala", "Royal Playhouse", "theatre", at(14, 13), "3500", 0),
    ("STARTS-SOON", "Late Show Preview", "The Blue Room", "concert", at(0, 0) + timedelta(hours=26), "500", 40),
]


def main() -> None:
    with SessionLocal() as db:
        repo = EventRepository(db)
        created = 0
        for code, name, venue, category, starts_at, price, seats in DEMO:
            if repo.get_by_code(code):
                continue
            repo.add(Event(
                code=code, name=name, venue=venue, category=category,
                starts_at=starts_at, price=Decimal(price), seats_available=seats,
            ))
            created += 1
    print(f"Added {created} demo event(s).")


if __name__ == "__main__":
    main()