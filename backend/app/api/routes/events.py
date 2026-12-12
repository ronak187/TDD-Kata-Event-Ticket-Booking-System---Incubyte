from datetime import date
from decimal import Decimal

from fastapi import APIRouter, Depends, Query, status

from app.api.deps import get_current_user, get_event_service, require_admin
from app.schemas.event import EventCreate, EventResponse, EventUpdate, AddSeatsRequest
from app.services.event_service import EventService

# Router-level dependency: EVERY events endpoint needs a valid token.
# Admin-only endpoints add require_admin on top.
router = APIRouter(
    prefix="/api/events", tags=["events"], dependencies=[Depends(get_current_user)]
)


@router.post(
    "", response_model=EventResponse, status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
def create_event(body: EventCreate, service: EventService = Depends(get_event_service)):
    return service.create_event(**body.model_dump())


@router.get("", response_model=list[EventResponse])
def list_events(service: EventService = Depends(get_event_service)):
    return service.list_upcoming()


# Declared before any "/{event_id}" GET route so "search" is never read as an id.
@router.get("/search", response_model=list[EventResponse])
def search_events(
    name: str | None = None,
    venue: str | None = None,
    category: str | None = None,
    date_from: date | None = Query(None, description="YYYY-MM-DD, UTC, inclusive"),
    date_to: date | None = Query(None, description="YYYY-MM-DD, UTC, inclusive"),
    min_price: Decimal | None = Query(None, ge=0),
    max_price: Decimal | None = Query(None, ge=0),
    service: EventService = Depends(get_event_service),
):
    return service.search(
        name=name, venue=venue, category=category, date_from=date_from,
        date_to=date_to, min_price=min_price, max_price=max_price,
    )


@router.put(
    "/{event_id}", response_model=EventResponse, dependencies=[Depends(require_admin)]
)
def update_event(
    event_id: int, body: EventUpdate, service: EventService = Depends(get_event_service)
):
    return service.update_event(event_id, body.model_dump(exclude_unset=True))


@router.delete(
    "/{event_id}", status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
def delete_event(event_id: int, service: EventService = Depends(get_event_service)) -> None:
    service.delete_event(event_id)
    
@router.post(
    "/{event_id}/add-seats", response_model=EventResponse, dependencies=[Depends(require_admin)]
)
def add_seats(
    event_id: int, body: AddSeatsRequest, service: EventService = Depends(get_event_service)
):
    return service.add_seats(event_id, body.seats)