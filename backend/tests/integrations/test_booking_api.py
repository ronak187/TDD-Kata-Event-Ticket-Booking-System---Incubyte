from datetime import datetime, timedelta, timezone
from decimal import Decimal

import pytest

from app.models.booking import Booking, BookingStatus
from app.models.user import UserRole


@pytest.fixture
def user(make_user):
    return make_user()


@pytest.fixture
def other_user(make_user):
    return make_user()


@pytest.fixture
def admin(make_user):
    return make_user(UserRole.ADMIN)


def book(client, headers, event_id, tickets=2):
    return client.post(f"/api/events/{event_id}/book", headers=headers, json={"tickets": tickets})


def seats_of(db_session, event):
    db_session.refresh(event)
    return event.seats_available


def direct_booking(db_session, user, event, tickets=1, status=BookingStatus.CONFIRMED):
    """Insert a booking directly (needed for events that can no longer be booked)."""
    booking = Booking(
        user_id=user.id, event_id=event.id, tickets=tickets,
        total_price=event.price * tickets, status=status,
    )
    db_session.add(booking)
    db_session.commit()
    return booking


# ================================================================= POST /events/{id}/book


def test_book_returns_201_with_the_full_booking_record(client, user, auth_headers, make_event):
    event = make_event(price=Decimal("499.50"), seats_available=10)
    response = book(client, auth_headers(user), event.id, 3)
    body = response.json()
    assert response.status_code == 201
    assert body["user_id"] == user.id
    assert body["tickets"] == 3
    assert body["total_price"] == 1498.5
    assert body["status"] == "confirmed"
    assert body["booked_at"]
    assert body["cancelled_at"] is None
    assert body["can_cancel"] is True
    assert body["event"]["id"] == event.id
    assert body["event"]["code"] == event.code


def test_book_decreases_seats_available_in_the_event_list(
    client, user, auth_headers, make_event
):
    event = make_event(seats_available=10)
    book(client, auth_headers(user), event.id, 4)
    events = client.get("/api/events", headers=auth_headers(user)).json()
    assert next(e for e in events if e["id"] == event.id)["seats_available"] == 6


def test_seats_decrease_cumulatively_across_users(
    client, user, other_user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=10)
    book(client, auth_headers(user), event.id, 3)
    book(client, auth_headers(other_user), event.id, 2)
    assert seats_of(db_session, event) == 5


def test_booking_total_keeps_the_price_at_booking_time(
    client, user, admin, auth_headers, make_event
):
    event = make_event(price=Decimal("500.00"))
    book(client, auth_headers(user), event.id, 2)
    client.put(f"/api/events/{event.id}", headers=auth_headers(admin), json={"price": 10})
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert mine[0]["total_price"] == 1000.0


def test_admin_can_book_too(client, admin, auth_headers, make_event):
    event = make_event()
    assert book(client, auth_headers(admin), event.id, 1).status_code == 201


def test_booking_exactly_the_remaining_seats_succeeds(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=5)
    assert book(client, auth_headers(user), event.id, 5).status_code == 201
    assert seats_of(db_session, event) == 0


INVALID_TICKET_BODIES = [
    pytest.param({"tickets": 0}, id="zero"),
    pytest.param({"tickets": -1}, id="negative"),
    pytest.param({"tickets": 1.5}, id="fraction"),
    pytest.param({"tickets": "2"}, id="numeric-string"),
    pytest.param({"tickets": True}, id="boolean"),
    pytest.param({"tickets": None}, id="null"),
    pytest.param({}, id="missing"),
]


@pytest.mark.parametrize("payload", INVALID_TICKET_BODIES)
def test_invalid_ticket_count_returns_422_and_leaves_seats_unchanged(
    client, user, auth_headers, make_event, db_session, payload
):
    event = make_event(seats_available=10)
    response = client.post(
        f"/api/events/{event.id}/book", headers=auth_headers(user), json=payload
    )
    assert response.status_code == 422
    assert seats_of(db_session, event) == 10
    assert client.get("/api/bookings/me", headers=auth_headers(user)).json() == []


def test_booking_more_than_available_returns_409_with_clear_message(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=5)
    response = book(client, auth_headers(user), event.id, 6)
    assert response.status_code == 409
    assert "Only 5 seat(s) available" in response.json()["detail"]
    assert seats_of(db_session, event) == 5


def test_booking_a_sold_out_event_returns_409(client, user, other_user, auth_headers, make_event):
    event = make_event(seats_available=2)
    book(client, auth_headers(user), event.id, 2)
    response = book(client, auth_headers(other_user), event.id, 1)
    assert response.status_code == 409
    assert "sold out" in response.json()["detail"]


def test_booking_a_past_event_returns_409_and_leaves_seats_unchanged(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(starts_at=datetime.now(timezone.utc) - timedelta(hours=1))
    response = book(client, auth_headers(user), event.id, 1)
    assert response.status_code == 409
    assert "already started" in response.json()["detail"]
    assert seats_of(db_session, event) == 10


def test_booking_an_unknown_event_returns_404(client, user, auth_headers):
    assert book(client, auth_headers(user), 999999, 1).status_code == 404


def test_booking_without_a_token_returns_401(client, make_event):
    event = make_event()
    response = client.post(f"/api/events/{event.id}/book", json={"tickets": 1})
    assert response.status_code == 401


# ================================================================= GET /bookings/me


def test_my_bookings_returns_only_my_bookings_newest_first(
    client, user, other_user, auth_headers, make_event
):
    event = make_event(seats_available=20)
    first = book(client, auth_headers(user), event.id, 1).json()
    second = book(client, auth_headers(user), event.id, 2).json()
    book(client, auth_headers(other_user), event.id, 1)
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert [b["id"] for b in mine] == [second["id"], first["id"]]
    assert all(b["user_id"] == user.id for b in mine)


def test_my_bookings_is_empty_for_a_new_user(client, user, auth_headers):
    response = client.get("/api/bookings/me", headers=auth_headers(user))
    assert response.status_code == 200
    assert response.json() == []


def test_my_bookings_requires_a_token(client):
    assert client.get("/api/bookings/me").status_code == 401


def test_can_cancel_flag_is_true_only_while_cancelling_is_possible(
    client, user, auth_headers, make_event, db_session
):
    upcoming = make_event()
    started = make_event(starts_at=datetime.now(timezone.utc) - timedelta(hours=1))
    cancelled = book(client, auth_headers(user), upcoming.id, 1).json()
    client.post(f"/api/bookings/{cancelled['id']}/cancel", headers=auth_headers(user))
    active = book(client, auth_headers(user), upcoming.id, 1).json()
    past = direct_booking(db_session, user, started)

    flags = {
        b["id"]: b["can_cancel"]
        for b in client.get("/api/bookings/me", headers=auth_headers(user)).json()
    }
    assert flags[active["id"]] is True
    assert flags[cancelled["id"]] is False
    assert flags[past.id] is False


# ================================================================= POST /bookings/{id}/cancel


def test_owner_can_cancel_and_seats_are_restored(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=10)
    booking = book(client, auth_headers(user), event.id, 4).json()
    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(user))
    body = response.json()
    assert response.status_code == 200
    assert body["status"] == "cancelled"
    assert body["cancelled_at"] is not None
    assert body["can_cancel"] is False
    assert seats_of(db_session, event) == 10


def test_another_user_cannot_cancel_my_booking(
    client, user, other_user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=10)
    booking = book(client, auth_headers(user), event.id, 4).json()
    response = client.post(
        f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(other_user)
    )
    assert response.status_code == 403
    assert seats_of(db_session, event) == 6
    mine = client.get("/api/bookings/me", headers=auth_headers(user)).json()
    assert mine[0]["status"] == "confirmed"


def test_even_an_admin_cannot_cancel_someone_elses_booking(
    client, user, admin, auth_headers, make_event
):
    event = make_event()
    booking = book(client, auth_headers(user), event.id, 1).json()
    response = client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(admin))
    assert response.status_code == 403


def test_cancelling_twice_returns_409_and_seats_are_restored_only_once(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(seats_available=10)
    booking = book(client, auth_headers(user), event.id, 4).json()
    url = f"/api/bookings/{booking['id']}/cancel"
    assert client.post(url, headers=auth_headers(user)).status_code == 200
    second = client.post(url, headers=auth_headers(user))
    assert second.status_code == 409
    assert "already been cancelled" in second.json()["detail"]
    assert seats_of(db_session, event) == 10


def test_cancelling_after_the_event_started_returns_409(
    client, user, auth_headers, make_event, db_session
):
    event = make_event(starts_at=datetime.now(timezone.utc) - timedelta(hours=1), seats_available=6)
    booking = direct_booking(db_session, user, event, tickets=4)
    response = client.post(f"/api/bookings/{booking.id}/cancel", headers=auth_headers(user))
    assert response.status_code == 409
    assert "started" in response.json()["detail"]
    assert seats_of(db_session, event) == 6


def test_cancelling_an_unknown_booking_returns_404(client, user, auth_headers):
    response = client.post("/api/bookings/999999/cancel", headers=auth_headers(user))
    assert response.status_code == 404


def test_cancelling_without_a_token_returns_401(client):
    assert client.post("/api/bookings/1/cancel").status_code == 401


def test_cancelled_seats_can_be_booked_by_someone_else(
    client, user, other_user, auth_headers, make_event
):
    event = make_event(seats_available=3)
    booking = book(client, auth_headers(user), event.id, 3).json()
    client.post(f"/api/bookings/{booking['id']}/cancel", headers=auth_headers(user))
    assert book(client, auth_headers(other_user), event.id, 3).status_code == 201


# ================================================================= POST /events/{id}/add-seats


def test_admin_can_add_seats(client, admin, auth_headers, make_event):
    event = make_event(seats_available=5)
    response = client.post(
        f"/api/events/{event.id}/add-seats", headers=auth_headers(admin), json={"seats": 50}
    )
    assert response.status_code == 200
    assert response.json()["seats_available"] == 55


def test_regular_user_cannot_add_seats(client, user, auth_headers, make_event, db_session):
    event = make_event(seats_available=5)
    response = client.post(
        f"/api/events/{event.id}/add-seats", headers=auth_headers(user), json={"seats": 50}
    )
    assert response.status_code == 403
    assert seats_of(db_session, event) == 5


def test_add_seats_without_a_token_returns_401(client, make_event):
    event = make_event()
    assert client.post(f"/api/events/{event.id}/add-seats", json={"seats": 5}).status_code == 401


@pytest.mark.parametrize(
    "payload",
    [{"seats": 0}, {"seats": -5}, {"seats": 1.5}, {"seats": "5"}, {"seats": True}, {}],
    ids=["zero", "negative", "fraction", "numeric-string", "boolean", "missing"],
)
def test_add_seats_rejects_invalid_counts(
    client, admin, auth_headers, make_event, db_session, payload
):
    event = make_event(seats_available=5)
    response = client.post(
        f"/api/events/{event.id}/add-seats", headers=auth_headers(admin), json=payload
    )
    assert response.status_code == 422
    assert seats_of(db_session, event) == 5


def test_add_seats_to_unknown_event_returns_404(client, admin, auth_headers):
    response = client.post(
        "/api/events/999999/add-seats", headers=auth_headers(admin), json={"seats": 5}
    )
    assert response.status_code == 404


def test_added_seats_make_a_sold_out_event_bookable_again(
    client, user, admin, auth_headers, make_event
):
    event = make_event(seats_available=1)
    book(client, auth_headers(user), event.id, 1)
    assert book(client, auth_headers(user), event.id, 1).status_code == 409
    client.post(f"/api/events/{event.id}/add-seats", headers=auth_headers(admin), json={"seats": 5})
    assert book(client, auth_headers(user), event.id, 1).status_code == 201


# ================================================================= DELETE event with bookings


def test_deleting_an_event_with_bookings_returns_409_and_keeps_the_event(
    client, user, admin, auth_headers, make_event
):
    event = make_event()
    book(client, auth_headers(user), event.id, 1)
    response = client.delete(f"/api/events/{event.id}", headers=auth_headers(admin))
    assert response.status_code == 409
    listed = client.get("/api/events", headers=auth_headers(admin)).json()
    assert event.id in [e["id"] for e in listed]