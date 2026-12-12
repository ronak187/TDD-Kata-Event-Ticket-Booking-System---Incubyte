from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.core.errors import (
    DuplicateEventCode,
    EventNotFound,
    InvalidEventDates,
    InvalidSearchFilter,
)
from app.services.event_service import EventService

FIXED_NOW = datetime(2030, 1, 1, 12, 0, tzinfo=timezone.utc)


class FakeEventRepository:
    """In-memory stand-in for EventRepository (unit tests only).

    search() only records what it was called with: SQL filtering is covered by the
    repository integration tests, so here we check the service builds the right filters.
    """

    def __init__(self):
        self.events = []
        self._next_id = 1
        self.last_filters = None
        self.last_now = None

    def get(self, event_id):
        return next((e for e in self.events if e.id == event_id), None)

    def get_by_code(self, code):
        return next((e for e in self.events if e.code == code), None)

    def add(self, event):
        event.id = self._next_id
        self._next_id += 1
        self.events.append(event)
        return event

    def save(self, event):
        return event

    def delete(self, event):
        self.events.remove(event)

    def list_upcoming(self, now):
        upcoming = [e for e in self.events if e.starts_at > now]
        return sorted(upcoming, key=lambda e: (e.starts_at, e.id))

    def search(self, filters, now):
        self.last_filters = filters
        self.last_now = now
        return []


@pytest.fixture
def repo():
    return FakeEventRepository()


@pytest.fixture
def service(repo):
    return EventService(repo, clock=lambda: FIXED_NOW)


def new_event(service, **overrides):
    data = dict(
        code="EVT-1",
        name="Rock Night",
        venue="City Arena",
        category="concert",
        starts_at=FIXED_NOW + timedelta(days=1),
        price=Decimal("499.50"),
        seats_available=100,
    )
    data.update(overrides)
    return service.create_event(**data)


# ---------------------------------------------------------------- create


def test_create_event_persists_and_returns_event_with_id(service, repo):
    event = new_event(service)
    assert event.id is not None
    assert repo.get(event.id) is event


def test_create_event_stores_given_values(service):
    event = new_event(service)
    assert event.name == "Rock Night"
    assert event.venue == "City Arena"
    assert event.price == Decimal("499.50")
    assert event.seats_available == 100


def test_create_event_normalizes_code_name_venue_and_category(service):
    event = new_event(
        service, code="  evt-9 ", name="  Rock Night ", venue=" City Arena  ", category=" Concert "
    )
    assert event.code == "EVT-9"
    assert event.name == "Rock Night"
    assert event.venue == "City Arena"
    assert event.category == "concert"


def test_create_event_rejects_duplicate_code(service):
    new_event(service, code="EVT-1")
    with pytest.raises(DuplicateEventCode):
        new_event(service, code="EVT-1", name="Another event")


def test_create_event_rejects_duplicate_code_with_different_case_and_spaces(service):
    new_event(service, code="EVT-1")
    with pytest.raises(DuplicateEventCode):
        new_event(service, code=" evt-1 ")


def test_duplicate_code_does_not_add_a_second_event(service, repo):
    new_event(service, code="EVT-1")
    with pytest.raises(DuplicateEventCode):
        new_event(service, code="EVT-1")
    assert len(repo.events) == 1


def test_create_event_without_end_time_has_no_ends_at(service):
    assert new_event(service).ends_at is None


def test_create_event_accepts_end_time_after_start(service):
    start = FIXED_NOW + timedelta(days=1)
    event = new_event(service, starts_at=start, ends_at=start + timedelta(hours=3))
    assert event.ends_at == start + timedelta(hours=3)


def test_create_event_rejects_end_time_before_start(service, repo):
    start = FIXED_NOW + timedelta(days=1)
    with pytest.raises(InvalidEventDates):
        new_event(service, starts_at=start, ends_at=start - timedelta(hours=1))
    assert repo.events == []


def test_create_event_rejects_end_time_equal_to_start(service):
    start = FIXED_NOW + timedelta(days=1)
    with pytest.raises(InvalidEventDates):
        new_event(service, starts_at=start, ends_at=start)


def test_create_event_allows_a_start_in_the_past(service):
    """The brief doesn't forbid it; booking a past event is blocked by the booking rules."""
    event = new_event(service, starts_at=FIXED_NOW - timedelta(days=1))
    assert event.id is not None


# ---------------------------------------------------------------- update


def test_update_event_changes_only_the_given_fields(service):
    event = new_event(service)
    updated = service.update_event(event.id, {"name": "New name", "price": Decimal("10.00")})
    assert updated.name == "New name"
    assert updated.price == Decimal("10.00")
    assert updated.venue == "City Arena"
    assert updated.seats_available == 100


def test_update_event_allows_keeping_its_own_code(service):
    event = new_event(service, code="EVT-1")
    updated = service.update_event(event.id, {"code": "EVT-1", "name": "Renamed"})
    assert updated.code == "EVT-1"
    assert updated.name == "Renamed"


def test_update_event_allows_own_code_in_different_case(service):
    event = new_event(service, code="EVT-1")
    updated = service.update_event(event.id, {"code": "evt-1"})
    assert updated.code == "EVT-1"


def test_update_event_rejects_code_used_by_another_event(service):
    new_event(service, code="EVT-1")
    other = new_event(service, code="EVT-2")
    with pytest.raises(DuplicateEventCode):
        service.update_event(other.id, {"code": "EVT-1"})
    assert other.code == "EVT-2"


def test_update_event_rejects_other_events_code_in_different_case(service):
    new_event(service, code="EVT-1")
    other = new_event(service, code="EVT-2")
    with pytest.raises(DuplicateEventCode):
        service.update_event(other.id, {"code": " evt-1 "})


def test_update_event_normalizes_new_code(service):
    event = new_event(service, code="EVT-1")
    assert service.update_event(event.id, {"code": " evt-7 "}).code == "EVT-7"


def test_update_unknown_event_raises_not_found(service):
    with pytest.raises(EventNotFound):
        service.update_event(999, {"name": "x"})


def test_update_event_rejects_end_time_before_stored_start(service):
    start = FIXED_NOW + timedelta(days=1)
    event = new_event(service, starts_at=start)
    with pytest.raises(InvalidEventDates):
        service.update_event(event.id, {"ends_at": start - timedelta(hours=1)})
    assert event.ends_at is None


def test_update_event_rejects_moving_start_past_stored_end_and_leaves_event_unchanged(service):
    start = FIXED_NOW + timedelta(days=1)
    end = start + timedelta(hours=2)
    event = new_event(service, starts_at=start, ends_at=end)
    with pytest.raises(InvalidEventDates):
        service.update_event(event.id, {"starts_at": end + timedelta(hours=1)})
    assert event.starts_at == start
    assert event.ends_at == end


def test_update_event_allows_moving_start_and_end_together(service):
    start = FIXED_NOW + timedelta(days=1)
    event = new_event(service, starts_at=start, ends_at=start + timedelta(hours=2))
    new_start = start + timedelta(days=10)
    updated = service.update_event(
        event.id, {"starts_at": new_start, "ends_at": new_start + timedelta(hours=2)}
    )
    assert updated.starts_at == new_start
    assert updated.ends_at == new_start + timedelta(hours=2)


def test_update_event_can_clear_end_time(service):
    start = FIXED_NOW + timedelta(days=1)
    event = new_event(service, starts_at=start, ends_at=start + timedelta(hours=2))
    assert service.update_event(event.id, {"ends_at": None}).ends_at is None


def test_update_event_never_changes_seats(service):
    event = new_event(service, seats_available=100)
    service.update_event(event.id, {"name": "Renamed"})
    assert event.seats_available == 100


# ---------------------------------------------------------------- delete


def test_delete_event_removes_it(service, repo):
    event = new_event(service)
    service.delete_event(event.id)
    assert repo.get(event.id) is None


def test_delete_unknown_event_raises_not_found(service):
    with pytest.raises(EventNotFound):
        service.delete_event(999)


# ---------------------------------------------------------------- list upcoming


def test_list_upcoming_returns_only_future_events_in_date_order(service):
    later = new_event(service, code="LATER", starts_at=FIXED_NOW + timedelta(days=5))
    sooner = new_event(service, code="SOON", starts_at=FIXED_NOW + timedelta(days=1))
    new_event(service, code="PAST", starts_at=FIXED_NOW - timedelta(days=1))
    assert service.list_upcoming() == [sooner, later]


def test_list_upcoming_excludes_event_that_starts_exactly_now(service):
    new_event(service, starts_at=FIXED_NOW)
    assert service.list_upcoming() == []


def test_list_upcoming_is_empty_when_there_are_no_events(service):
    assert service.list_upcoming() == []


# ---------------------------------------------------------------- search (filter building)


def test_search_with_no_filters_passes_empty_filters_and_current_time(service, repo):
    service.search()
    f = repo.last_filters
    assert (f.name, f.venue, f.category) == (None, None, None)
    assert (f.starts_from, f.starts_before, f.min_price, f.max_price) == (None, None, None, None)
    assert repo.last_now == FIXED_NOW


def test_search_trims_text_filters_and_lowercases_category(service, repo):
    service.search(name="  rock ", venue=" arena  ", category="  Concert ")
    assert repo.last_filters.name == "rock"
    assert repo.last_filters.venue == "arena"
    assert repo.last_filters.category == "concert"


def test_search_treats_blank_text_filters_as_not_given(service, repo):
    service.search(name="   ", venue="", category=" ")
    f = repo.last_filters
    assert (f.name, f.venue, f.category) == (None, None, None)


def test_search_date_from_becomes_start_of_that_utc_day(service, repo):
    service.search(date_from=date(2030, 2, 10))
    assert repo.last_filters.starts_from == datetime(2030, 2, 10, tzinfo=timezone.utc)


def test_search_date_to_is_inclusive_so_it_becomes_start_of_next_day(service, repo):
    service.search(date_to=date(2030, 2, 10))
    assert repo.last_filters.starts_before == datetime(2030, 2, 11, tzinfo=timezone.utc)


def test_search_date_to_rolls_over_month_end(service, repo):
    service.search(date_to=date(2030, 2, 28))
    assert repo.last_filters.starts_before == datetime(2030, 3, 1, tzinfo=timezone.utc)


def test_search_passes_price_range_through(service, repo):
    service.search(min_price=Decimal("100"), max_price=Decimal("500"))
    assert repo.last_filters.min_price == Decimal("100")
    assert repo.last_filters.max_price == Decimal("500")


def test_search_rejects_date_from_after_date_to(service):
    with pytest.raises(InvalidSearchFilter):
        service.search(date_from=date(2030, 2, 11), date_to=date(2030, 2, 10))


def test_search_allows_same_day_range(service):
    service.search(date_from=date(2030, 2, 10), date_to=date(2030, 2, 10))


def test_search_rejects_min_price_above_max_price(service):
    with pytest.raises(InvalidSearchFilter):
        service.search(min_price=Decimal("500"), max_price=Decimal("100"))


def test_search_allows_equal_min_and_max_price(service):
    service.search(min_price=Decimal("100"), max_price=Decimal("100"))


def test_invalid_search_does_not_reach_the_repository(service, repo):
    with pytest.raises(InvalidSearchFilter):
        service.search(min_price=Decimal("5"), max_price=Decimal("1"))
    assert repo.last_filters is None