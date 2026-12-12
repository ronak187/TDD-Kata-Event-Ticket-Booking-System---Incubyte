from datetime import datetime, timezone
from decimal import Decimal

import pytest

from app.core.errors import EventNotFound, InvalidSeatCount
from app.models.event import Event
from app.services.event_service import EventService


class FakeSeatRepository:
    def __init__(self, event):
        self.event = event
        self.calls = 0

    def add_seats(self, event_id, seats):
        self.calls += 1
        if event_id != self.event.id:
            return None
        self.event.seats_available += seats
        return self.event


@pytest.fixture
def event():
    return Event(
        id=1, code="EVT-1", name="x", venue="y", category="concert",
        starts_at=datetime(2030, 1, 1, tzinfo=timezone.utc),
        price=Decimal("10"), seats_available=5,
    )


@pytest.fixture
def repo(event):
    return FakeSeatRepository(event)


@pytest.fixture
def service(repo):
    return EventService(repo)


def test_add_seats_increases_available_seats(service, event):
    assert service.add_seats(1, 50).seats_available == 55


def test_add_seats_can_be_repeated(service, event):
    service.add_seats(1, 10)
    service.add_seats(1, 5)
    assert event.seats_available == 20


@pytest.mark.parametrize("seats", [0, -5, 1.5, "5", None, True])
def test_add_seats_rejects_invalid_counts_without_touching_the_repository(
    service, repo, event, seats
):
    with pytest.raises(InvalidSeatCount):
        service.add_seats(1, seats)
    assert repo.calls == 0
    assert event.seats_available == 5


def test_add_seats_to_unknown_event_raises_not_found(service):
    with pytest.raises(EventNotFound):
        service.add_seats(999, 10)