from datetime import datetime, timezone
from decimal import Decimal

import pytest
from pydantic import ValidationError

from app.schemas.booking import BookRequest
from app.schemas.event import AddSeatsRequest, EventCreate, EventResponse, EventUpdate

START = datetime(2040, 5, 1, 18, tzinfo=timezone.utc)


def valid(**overrides):
    data = dict(
        code="evt-1", name="Rock Night", venue="City Arena", category="Concert",
        starts_at=START, price=Decimal("499.50"), seats_available=100,
    )
    data.update(overrides)
    return data


# ---------------------------------------------------------------- EventCreate


def test_event_create_normalizes_code_name_and_category():
    event = EventCreate(**valid(code="  evt-1 ", name="  Rock Night ", category=" Concert "))
    assert event.code == "EVT-1"
    assert event.name == "Rock Night"
    assert event.category == "concert"


@pytest.mark.parametrize("code", ["", "   ", "bad code", "evt/1", "evt@1", "a" * 51])
def test_event_create_rejects_invalid_codes(code):
    with pytest.raises(ValidationError):
        EventCreate(**valid(code=code))


@pytest.mark.parametrize("field", ["name", "venue", "category"])
def test_event_create_rejects_blank_text_fields(field):
    with pytest.raises(ValidationError):
        EventCreate(**valid(**{field: "   "}))


def test_event_create_rejects_a_datetime_without_timezone():
    with pytest.raises(ValidationError):
        EventCreate(**valid(starts_at=datetime(2040, 5, 1, 18)))


@pytest.mark.parametrize("price", [Decimal("-0.01"), Decimal("10.123"), Decimal("123456789.00")])
def test_event_create_rejects_invalid_prices(price):
    with pytest.raises(ValidationError):
        EventCreate(**valid(price=price))


def test_event_create_accepts_a_free_event():
    assert EventCreate(**valid(price=Decimal("0"))).price == 0


@pytest.mark.parametrize("seats", [-1, 1.5, "5", True, None])
def test_event_create_rejects_invalid_seat_counts(seats):
    with pytest.raises(ValidationError):
        EventCreate(**valid(seats_available=seats))


def test_event_create_accepts_zero_seats():
    assert EventCreate(**valid(seats_available=0)).seats_available == 0


def test_event_create_end_time_is_optional():
    assert EventCreate(**valid()).ends_at is None


def test_event_create_rejects_end_before_or_equal_to_start():
    with pytest.raises(ValidationError):
        EventCreate(**valid(ends_at=datetime(2040, 5, 1, 10, tzinfo=timezone.utc)))
    with pytest.raises(ValidationError):
        EventCreate(**valid(ends_at=START))


# ---------------------------------------------------------------- EventUpdate


def test_event_update_requires_at_least_one_field():
    with pytest.raises(ValidationError):
        EventUpdate()


def test_event_update_ignores_unknown_fields_so_seats_cannot_be_edited():
    with pytest.raises(ValidationError):  # nothing editable was sent
        EventUpdate(seats_available=5)


def test_event_update_only_reports_the_fields_that_were_sent():
    update = EventUpdate(name="Renamed")
    assert update.model_dump(exclude_unset=True) == {"name": "Renamed"}


@pytest.mark.parametrize("field", ["code", "name", "venue", "category", "starts_at", "price"])
def test_event_update_rejects_null_for_required_fields(field):
    with pytest.raises(ValidationError):
        EventUpdate(**{field: None})


def test_event_update_allows_clearing_the_end_time():
    update = EventUpdate(ends_at=None)
    assert update.model_dump(exclude_unset=True) == {"ends_at": None}


def test_event_update_normalizes_code_and_category():
    update = EventUpdate(code=" evt-2 ", category=" Sports ")
    assert update.code == "EVT-2"
    assert update.category == "sports"


# ---------------------------------------------------------------- EventResponse


def test_event_response_serializes_price_as_a_number_in_json():
    response = EventResponse(
        id=1, code="EVT-1", name="n", venue="v", category="concert", starts_at=START,
        price=Decimal("499.50"), seats_available=3, ends_at=None,
        created_at=START, updated_at=START,
    )
    assert response.model_dump(mode="json")["price"] == 499.5


# ---------------------------------------------------------------- BookRequest / AddSeatsRequest


@pytest.mark.parametrize("value", [0, -1, 1.5, "2", True, None])
def test_book_request_rejects_invalid_ticket_counts(value):
    with pytest.raises(ValidationError):
        BookRequest(tickets=value)


def test_book_request_accepts_a_whole_number():
    assert BookRequest(tickets=3).tickets == 3


@pytest.mark.parametrize("value", [0, -1, 1.5, "2", True, None, 1_000_001])
def test_add_seats_request_rejects_invalid_counts(value):
    with pytest.raises(ValidationError):
        AddSeatsRequest(seats=value)


def test_add_seats_request_accepts_the_upper_limit():
    assert AddSeatsRequest(seats=1_000_000).seats == 1_000_000