from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models.user import UserRole

UTC = timezone.utc


@pytest.fixture
def admin(make_user):
    return make_user(UserRole.ADMIN)


@pytest.fixture
def user(make_user):
    return make_user()


def payload(**overrides):
    data = {
        "code": "rock-2040", "name": "Rock Night", "venue": "City Arena",
        "category": "Concert", "starts_at": "2040-05-01T18:00:00+05:30",
        "price": 499.5, "seats_available": 100,
    }
    data.update(overrides)
    return data


def without(key):
    data = payload()
    del data[key]
    return data


def create(client, headers, **overrides):
    return client.post("/api/events", headers=headers, json=payload(**overrides))


def codes(response):
    return [e["code"] for e in response.json()]


# ================================================================= POST /api/events


def test_admin_can_create_an_event(client, admin, auth_headers):
    response = create(client, auth_headers(admin))
    body = response.json()
    assert response.status_code == 201
    assert body["id"] is not None
    assert body["code"] == "ROCK-2040"          # normalised to upper case
    assert body["category"] == "concert"        # normalised to lower case
    assert body["price"] == 499.5
    assert body["seats_available"] == 100
    assert body["ends_at"] is None
    assert body["created_at"] and body["updated_at"]


def test_created_event_keeps_the_exact_moment_in_time(client, admin, auth_headers):
    body = create(client, auth_headers(admin)).json()
    assert datetime.fromisoformat(body["starts_at"]) == datetime(2040, 5, 1, 12, 30, tzinfo=UTC)


def test_created_event_can_have_zero_seats(client, admin, auth_headers):
    assert create(client, auth_headers(admin), seats_available=0).status_code == 201


def test_created_event_can_have_an_end_time(client, admin, auth_headers):
    response = create(client, auth_headers(admin), ends_at="2040-05-01T23:00:00+05:30")
    assert response.status_code == 201
    assert response.json()["ends_at"] is not None


def test_creating_an_event_that_already_started_is_allowed(client, admin, auth_headers):
    """The brief doesn't forbid it; booking a past event is blocked by the booking rules."""
    assert create(client, auth_headers(admin), starts_at="2000-01-01T10:00:00Z").status_code == 201


def test_regular_user_cannot_create_an_event(client, user, auth_headers):
    response = create(client, auth_headers(user))
    assert response.status_code == 403
    assert response.json()["detail"] == "Admin access required"


def test_creating_an_event_without_a_token_returns_401(client):
    assert client.post("/api/events", json=payload()).status_code == 401


def test_creating_an_event_with_a_garbage_token_returns_401(client):
    response = client.post(
        "/api/events", headers={"Authorization": "Bearer garbage"}, json=payload()
    )
    assert response.status_code == 401


def test_duplicate_event_code_returns_409_with_clear_message(client, admin, auth_headers):
    create(client, auth_headers(admin))
    response = create(client, auth_headers(admin), name="Another event")
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]


def test_duplicate_event_code_in_a_different_case_returns_409(client, admin, auth_headers):
    create(client, auth_headers(admin), code="ABC-1")
    assert create(client, auth_headers(admin), code=" abc-1 ").status_code == 409


def test_rejected_duplicate_does_not_create_a_second_event(client, admin, auth_headers):
    create(client, auth_headers(admin))
    create(client, auth_headers(admin))
    assert len(client.get("/api/events", headers=auth_headers(admin)).json()) == 1


@pytest.mark.parametrize(
    "body",
    [
        pytest.param(without("code"), id="missing-code"),
        pytest.param(without("name"), id="missing-name"),
        pytest.param(without("venue"), id="missing-venue"),
        pytest.param(without("category"), id="missing-category"),
        pytest.param(without("starts_at"), id="missing-start"),
        pytest.param(without("price"), id="missing-price"),
        pytest.param(without("seats_available"), id="missing-seats"),
        pytest.param(payload(code="bad code!"), id="code-with-illegal-characters"),
        pytest.param(payload(name="   "), id="blank-name"),
        pytest.param(payload(starts_at="2040-05-01T18:00:00"), id="start-without-timezone"),
        pytest.param(payload(starts_at="not-a-date"), id="start-not-a-date"),
        pytest.param(payload(price=-1), id="negative-price"),
        pytest.param(payload(price=10.123), id="price-with-three-decimals"),
        pytest.param(payload(seats_available=-1), id="negative-seats"),
        pytest.param(payload(seats_available=1.5), id="fractional-seats"),
        pytest.param(payload(seats_available="10"), id="seats-as-string"),
        pytest.param(payload(ends_at="2040-05-01T10:00:00Z"), id="end-before-start"),
    ],
)
def test_invalid_event_payloads_return_422_and_create_nothing(
    client, admin, auth_headers, body
):
    headers = auth_headers(admin)
    assert client.post("/api/events", headers=headers, json=body).status_code == 422
    assert client.get("/api/events", headers=headers).json() == []


# ================================================================= GET /api/events


def test_list_requires_a_token(client):
    assert client.get("/api/events").status_code == 401


def test_regular_user_can_list_events(client, user, auth_headers, make_event):
    make_event()
    response = client.get("/api/events", headers=auth_headers(user))
    assert response.status_code == 200
    assert len(response.json()) == 1


def test_list_returns_only_upcoming_events_ordered_by_start(
    client, user, auth_headers, make_event
):
    now = datetime.now(UTC)
    make_event(code="LATER", starts_at=now + timedelta(days=20))
    make_event(code="SOON", starts_at=now + timedelta(days=2))
    make_event(code="PAST", starts_at=now - timedelta(days=2))
    response = client.get("/api/events", headers=auth_headers(user))
    assert codes(response) == ["SOON", "LATER"]


def test_list_is_empty_when_there_are_no_events(client, user, auth_headers):
    response = client.get("/api/events", headers=auth_headers(user))
    assert response.status_code == 200
    assert response.json() == []


def test_list_exposes_all_the_fields_the_ui_needs(client, user, auth_headers, make_event):
    make_event()
    event = client.get("/api/events", headers=auth_headers(user)).json()[0]
    expected = {
        "id", "code", "name", "venue", "category", "starts_at", "ends_at",
        "price", "seats_available", "created_at", "updated_at",
    }
    assert set(event) == expected


# ================================================================= GET /api/events/search


@pytest.fixture
def catalogue(make_event):
    make_event(
        code="ROCK", name="Rock Night", venue="City Arena", category="concert",
        starts_at=datetime(2040, 3, 10, 18, tzinfo=UTC), price=Decimal("500.00"),
    )
    make_event(
        code="JAZZ", name="Jazz Evening", venue="Blue Hall", category="concert",
        starts_at=datetime(2040, 3, 11, 20, tzinfo=UTC), price=Decimal("300.00"),
    )
    make_event(
        code="TECH", name="Tech Summit", venue="Convention Centre", category="conference",
        starts_at=datetime(2040, 4, 1, 9, tzinfo=UTC), price=Decimal("1500.00"),
    )
    make_event(
        code="OLD", name="Old Show", venue="City Arena", category="concert",
        starts_at=datetime(2000, 1, 1, 9, tzinfo=UTC), price=Decimal("100.00"),
    )


def search(client, user, auth_headers, **params):
    return client.get("/api/events/search", headers=auth_headers(user), params=params)


def test_search_requires_a_token(client):
    assert client.get("/api/events/search").status_code == 401


def test_search_route_is_not_mistaken_for_an_event_id(client, user, auth_headers):
    assert search(client, user, auth_headers).status_code == 200


def test_search_without_filters_returns_all_upcoming_events(client, user, auth_headers, catalogue):
    assert codes(search(client, user, auth_headers)) == ["ROCK", "JAZZ", "TECH"]


def test_search_by_name_ignores_case(client, user, auth_headers, catalogue):
    assert codes(search(client, user, auth_headers, name="ROCK")) == ["ROCK"]


def test_search_by_venue_matches_part_of_the_name(client, user, auth_headers, catalogue):
    assert codes(search(client, user, auth_headers, venue="hall")) == ["JAZZ"]


def test_search_by_category(client, user, auth_headers, catalogue):
    assert codes(search(client, user, auth_headers, category="Conference")) == ["TECH"]


def test_search_by_price_range_is_inclusive(client, user, auth_headers, catalogue):
    result = search(client, user, auth_headers, min_price=300, max_price=500)
    assert codes(result) == ["ROCK", "JAZZ"]


def test_search_by_date_range_includes_the_whole_end_day(client, user, auth_headers, catalogue):
    result = search(client, user, auth_headers, date_from="2040-03-11", date_to="2040-03-11")
    assert codes(result) == ["JAZZ"]


def test_search_by_date_range_across_days(client, user, auth_headers, catalogue):
    result = search(client, user, auth_headers, date_from="2040-03-10", date_to="2040-03-31")
    assert codes(result) == ["ROCK", "JAZZ"]


def test_search_combines_filters(client, user, auth_headers, catalogue):
    result = search(
        client, user, auth_headers, category="concert", venue="arena",
        max_price=600, date_from="2040-03-01",
    )
    assert codes(result) == ["ROCK"]


def test_search_never_returns_past_events(client, user, auth_headers, catalogue):
    assert "OLD" not in codes(search(client, user, auth_headers, venue="City Arena"))


def test_search_with_no_match_returns_an_empty_list(client, user, auth_headers, catalogue):
    response = search(client, user, auth_headers, name="nothing like this")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.parametrize(
    "params",
    [
        pytest.param({"date_from": "2040-03-11", "date_to": "2040-03-10"}, id="dates-reversed"),
        pytest.param({"min_price": 500, "max_price": 100}, id="prices-reversed"),
    ],
)
def test_search_with_an_inverted_range_returns_400(client, user, auth_headers, params):
    response = search(client, user, auth_headers, **params)
    assert response.status_code == 400
    assert "must not be" in response.json()["detail"]


@pytest.mark.parametrize(
    "params",
    [
        pytest.param({"date_from": "10-03-2040"}, id="bad-date-format"),
        pytest.param({"min_price": "cheap"}, id="price-not-a-number"),
        pytest.param({"min_price": -5}, id="negative-price"),
    ],
)
def test_search_with_malformed_values_returns_422(client, user, auth_headers, params):
    assert search(client, user, auth_headers, **params).status_code == 422


# ================================================================= PUT /api/events/{id}


def update(client, headers, event_id, **body):
    return client.put(f"/api/events/{event_id}", headers=headers, json=body)


def test_admin_can_partially_update_an_event(client, admin, auth_headers, make_event):
    event = make_event(venue="City Arena", seats_available=10)
    response = update(client, auth_headers(admin), event.id, name="Renamed", price=10)
    body = response.json()
    assert response.status_code == 200
    assert body["name"] == "Renamed"
    assert body["price"] == 10.0
    assert body["venue"] == "City Arena"
    assert body["seats_available"] == 10


def test_update_can_keep_the_events_own_code(client, admin, auth_headers, make_event):
    event = make_event(code="KEEP-1")
    response = update(client, auth_headers(admin), event.id, code="keep-1", name="Renamed")
    assert response.status_code == 200
    assert response.json()["code"] == "KEEP-1"


def test_update_cannot_take_another_events_code(client, admin, auth_headers, make_event):
    make_event(code="TAKEN")
    event = make_event(code="MINE")
    response = update(client, auth_headers(admin), event.id, code="taken")
    assert response.status_code == 409
    assert "already exists" in response.json()["detail"]
    listed = client.get("/api/events", headers=auth_headers(admin)).json()
    assert next(e for e in listed if e["id"] == event.id)["code"] == "MINE"


def test_update_cannot_change_seats(client, admin, auth_headers, make_event):
    event = make_event(seats_available=10)
    response = update(client, auth_headers(admin), event.id, name="Renamed", seats_available=999)
    assert response.status_code == 200
    assert response.json()["seats_available"] == 10


def test_update_with_only_seats_is_an_empty_update_and_returns_422(
    client, admin, auth_headers, make_event
):
    event = make_event()
    assert update(client, auth_headers(admin), event.id, seats_available=5).status_code == 422


def test_update_with_an_empty_body_returns_422(client, admin, auth_headers, make_event):
    event = make_event()
    assert update(client, auth_headers(admin), event.id).status_code == 422


@pytest.mark.parametrize("field", ["code", "name", "venue", "category", "starts_at", "price"])
def test_update_cannot_set_required_fields_to_null(client, admin, auth_headers, make_event, field):
    event = make_event()
    assert update(client, auth_headers(admin), event.id, **{field: None}).status_code == 422


@pytest.mark.parametrize(
    "body",
    [{"price": -1}, {"price": 1.234}, {"starts_at": "2040-05-01T18:00:00"}, {"name": "  "}],
    ids=["negative-price", "three-decimals", "naive-datetime", "blank-name"],
)
def test_update_with_invalid_values_returns_422(client, admin, auth_headers, make_event, body):
    event = make_event(name="Original", price=Decimal("500.00"))
    response = client.put(f"/api/events/{event.id}", headers=auth_headers(admin), json=body)
    assert response.status_code == 422
    listed = client.get("/api/events", headers=auth_headers(admin)).json()
    assert listed[0]["name"] == "Original"
    assert listed[0]["price"] == 500.0


def test_update_can_set_and_clear_the_end_time(client, admin, auth_headers, make_event):
    event = make_event(starts_at=datetime(2040, 5, 1, 18, tzinfo=UTC))
    headers = auth_headers(admin)
    assert update(client, headers, event.id, ends_at="2040-05-01T22:00:00Z").json()["ends_at"]
    assert update(client, headers, event.id, ends_at=None).json()["ends_at"] is None


def test_update_rejects_an_end_time_before_the_stored_start(
    client, admin, auth_headers, make_event
):
    event = make_event(starts_at=datetime(2040, 5, 1, 18, tzinfo=UTC))
    response = update(client, auth_headers(admin), event.id, ends_at="2040-05-01T10:00:00Z")
    assert response.status_code == 422
    assert "end time must be after" in response.json()["detail"]


def test_update_rejects_moving_the_start_past_the_stored_end_and_changes_nothing(
    client, admin, auth_headers, make_event
):
    event = make_event(
        starts_at=datetime(2040, 5, 1, 18, tzinfo=UTC), ends_at=datetime(2040, 5, 1, 22, tzinfo=UTC)
    )
    response = update(client, auth_headers(admin), event.id, starts_at="2040-05-02T18:00:00Z")
    assert response.status_code == 422
    stored = client.get("/api/events", headers=auth_headers(admin)).json()[0]
    assert datetime.fromisoformat(stored["starts_at"]) == datetime(2040, 5, 1, 18, tzinfo=UTC)


def test_update_unknown_event_returns_404(client, admin, auth_headers):
    assert update(client, auth_headers(admin), 999999, name="x").status_code == 404


def test_regular_user_cannot_update_an_event(client, user, auth_headers, make_event):
    event = make_event(name="Original")
    assert update(client, auth_headers(user), event.id, name="Hacked").status_code == 403


def test_update_without_a_token_returns_401(client, make_event):
    event = make_event()
    assert client.put(f"/api/events/{event.id}", json={"name": "x"}).status_code == 401


# ================================================================= DELETE /api/events/{id}


def test_admin_can_delete_an_event(client, admin, auth_headers, make_event):
    event = make_event()
    response = client.delete(f"/api/events/{event.id}", headers=auth_headers(admin))
    assert response.status_code == 204
    assert response.content == b""
    assert client.get("/api/events", headers=auth_headers(admin)).json() == []


def test_deleting_the_same_event_twice_returns_404_the_second_time(
    client, admin, auth_headers, make_event
):
    event = make_event()
    client.delete(f"/api/events/{event.id}", headers=auth_headers(admin))
    assert client.delete(f"/api/events/{event.id}", headers=auth_headers(admin)).status_code == 404


def test_delete_unknown_event_returns_404(client, admin, auth_headers):
    assert client.delete("/api/events/999999", headers=auth_headers(admin)).status_code == 404


def test_regular_user_cannot_delete_an_event(client, user, auth_headers, make_event):
    event = make_event()
    assert client.delete(f"/api/events/{event.id}", headers=auth_headers(user)).status_code == 403
    assert len(client.get("/api/events", headers=auth_headers(user)).json()) == 1


def test_delete_without_a_token_returns_401(client, make_event):
    event = make_event()
    assert client.delete(f"/api/events/{event.id}").status_code == 401