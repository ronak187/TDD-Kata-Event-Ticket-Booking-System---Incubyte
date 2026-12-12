from datetime import datetime, timezone
from decimal import Decimal
from itertools import count

import pytest

from app.core.errors import DuplicateEventCode
from app.models.event import Event
from app.repositories.event_repo import EventFilters, EventRepository

NOW = datetime(2030, 1, 1, tzinfo=timezone.utc)
_codes = count(1)


def dt(*args) -> datetime:
    return datetime(*args, tzinfo=timezone.utc)


def make_event(**overrides) -> Event:
    data = dict(
        code=f"EVT-{next(_codes)}",
        name="Rock Night",
        venue="City Arena",
        category="concert",
        starts_at=dt(2030, 2, 10, 18),
        price=Decimal("500.00"),
        seats_available=100,
    )
    data.update(overrides)
    return Event(**data)


@pytest.fixture
def repo(db_session):
    return EventRepository(db_session)


@pytest.fixture
def catalogue(repo):
    """Three upcoming events plus one past event."""
    rock = repo.add(make_event(
        code="ROCK", name="Rock Night", venue="City Arena", category="concert",
        starts_at=dt(2030, 2, 10, 18), price=Decimal("500.00"),
    ))
    jazz = repo.add(make_event(
        code="JAZZ", name="Jazz Evening", venue="Blue Hall", category="concert",
        starts_at=dt(2030, 2, 11, 20), price=Decimal("300.00"),
    ))
    tech = repo.add(make_event(
        code="TECH", name="Tech Summit", venue="Convention Centre", category="conference",
        starts_at=dt(2030, 3, 1, 9), price=Decimal("1500.00"),
    ))
    repo.add(make_event(
        code="OLD", name="Old Show", venue="City Arena", category="concert",
        starts_at=dt(2029, 12, 1, 18), price=Decimal("100.00"),
    ))
    return rock, jazz, tech


def codes(events) -> list[str]:
    return [e.code for e in events]


# ---------------------------------------------------------------- add / get / save / delete


def test_add_assigns_id_and_sets_timestamps(repo):
    event = repo.add(make_event())
    assert event.id is not None
    assert event.created_at is not None
    assert event.updated_at is not None


def test_get_returns_event_or_none(repo):
    event = repo.add(make_event(code="ABC"))
    assert repo.get(event.id).code == "ABC"
    assert repo.get(999999) is None


def test_get_by_code(repo):
    repo.add(make_event(code="ABC"))
    assert repo.get_by_code("ABC").code == "ABC"
    assert repo.get_by_code("NOPE") is None


def test_add_with_duplicate_code_raises_duplicate_event_code(repo):
    repo.add(make_event(code="SAME"))
    with pytest.raises(DuplicateEventCode):
        repo.add(make_event(code="SAME"))


def test_session_stays_usable_after_a_duplicate_code_error(repo):
    repo.add(make_event(code="SAME"))
    with pytest.raises(DuplicateEventCode):
        repo.add(make_event(code="SAME"))
    assert repo.add(make_event(code="OTHER")).id is not None


def test_save_persists_changes_and_refreshes_updated_at(repo):
    event = repo.add(make_event(code="ABC"))
    event.name = "Renamed"
    saved = repo.save(event)
    assert repo.get(saved.id).name == "Renamed"
    assert saved.updated_at >= saved.created_at


def test_save_with_code_taken_by_another_event_raises_duplicate(repo):
    repo.add(make_event(code="ONE"))
    two = repo.add(make_event(code="TWO"))
    two.code = "ONE"
    with pytest.raises(DuplicateEventCode):
        repo.save(two)


def test_delete_removes_event(repo):
    event = repo.add(make_event())
    repo.delete(event)
    assert repo.get(event.id) is None


# ---------------------------------------------------------------- list_upcoming


def test_list_upcoming_excludes_past_and_orders_by_start(repo, catalogue):
    assert codes(repo.list_upcoming(NOW)) == ["ROCK", "JAZZ", "TECH"]


def test_list_upcoming_excludes_event_starting_exactly_now(repo):
    repo.add(make_event(code="NOW", starts_at=NOW))
    assert repo.list_upcoming(NOW) == []


def test_list_upcoming_breaks_ties_by_id(repo):
    first = repo.add(make_event(code="A", starts_at=dt(2030, 5, 1)))
    second = repo.add(make_event(code="B", starts_at=dt(2030, 5, 1)))
    assert [e.id for e in repo.list_upcoming(NOW)] == [first.id, second.id]


# ---------------------------------------------------------------- search


def test_search_without_filters_returns_all_upcoming(repo, catalogue):
    assert codes(repo.search(EventFilters(), NOW)) == ["ROCK", "JAZZ", "TECH"]


def test_search_by_name_is_case_insensitive_contains(repo, catalogue):
    assert codes(repo.search(EventFilters(name="rock"), NOW)) == ["ROCK"]
    assert codes(repo.search(EventFilters(name="EVENING"), NOW)) == ["JAZZ"]


def test_search_by_venue_is_case_insensitive_contains(repo, catalogue):
    assert codes(repo.search(EventFilters(venue="arena"), NOW)) == ["ROCK"]


def test_search_by_category_is_exact(repo, catalogue):
    assert codes(repo.search(EventFilters(category="conference"), NOW)) == ["TECH"]
    assert codes(repo.search(EventFilters(category="conf"), NOW)) == []


def test_search_never_returns_past_events_even_when_filters_match(repo, catalogue):
    assert "OLD" not in codes(repo.search(EventFilters(venue="City Arena"), NOW))


def test_search_start_date_lower_bound_is_inclusive(repo, catalogue):
    result = repo.search(EventFilters(starts_from=dt(2030, 2, 11, 20)), NOW)
    assert codes(result) == ["JAZZ", "TECH"]


def test_search_start_date_upper_bound_is_exclusive(repo, catalogue):
    result = repo.search(EventFilters(starts_before=dt(2030, 2, 11, 20)), NOW)
    assert codes(result) == ["ROCK"]


def test_search_min_price_is_inclusive(repo, catalogue):
    assert codes(repo.search(EventFilters(min_price=Decimal("500")), NOW)) == ["ROCK", "TECH"]


def test_search_max_price_is_inclusive(repo, catalogue):
    assert codes(repo.search(EventFilters(max_price=Decimal("500")), NOW)) == ["ROCK", "JAZZ"]


def test_search_combines_all_filters_with_and(repo, catalogue):
    filters = EventFilters(
        name="jazz", venue="hall", category="concert",
        starts_from=dt(2030, 2, 1), starts_before=dt(2030, 3, 1),
        min_price=Decimal("100"), max_price=Decimal("400"),
    )
    assert codes(repo.search(filters, NOW)) == ["JAZZ"]


def test_search_returns_empty_list_when_nothing_matches(repo, catalogue):
    assert repo.search(EventFilters(name="does not exist"), NOW) == []


def test_search_treats_percent_as_a_literal_character(repo, catalogue):
    repo.add(make_event(code="PCT", name="100% Fun", starts_at=dt(2030, 4, 1)))
    assert codes(repo.search(EventFilters(name="%"), NOW)) == ["PCT"]
    assert codes(repo.search(EventFilters(name="100%"), NOW)) == ["PCT"]


def test_search_treats_underscore_as_a_literal_character(repo, catalogue):
    repo.add(make_event(code="UND", name="Fun_Run", starts_at=dt(2030, 4, 1)))
    assert codes(repo.search(EventFilters(name="_"), NOW)) == ["UND"]
    assert repo.search(EventFilters(name="Ro_k"), NOW) == []  # not a single-char wildcard