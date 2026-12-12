from fastapi import APIRouter, Depends, status

from app.api.deps import get_booking_service, get_current_user
from app.models.booking import Booking
from app.models.user import User
from app.schemas.booking import BookingResponse, BookRequest
from app.services.booking_service import BookingService

# Every endpoint here needs a valid token; ownership is enforced in the service.
router = APIRouter(prefix="/api", tags=["bookings"], dependencies=[Depends(get_current_user)])


def _to_response(booking: Booking, service: BookingService) -> BookingResponse:
    response = BookingResponse.model_validate(booking)
    response.can_cancel = service.is_cancellable(booking)
    return response


@router.post(
    "/events/{event_id}/book", response_model=BookingResponse, status_code=status.HTTP_201_CREATED
)
def book_tickets(
    event_id: int,
    body: BookRequest,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
):
    return _to_response(service.book(user.id, event_id, body.tickets), service)


@router.get("/bookings/me", response_model=list[BookingResponse])
def my_bookings(
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
):
    return [_to_response(b, service) for b in service.my_bookings(user.id)]


@router.post("/bookings/{booking_id}/cancel", response_model=BookingResponse)
def cancel_booking(
    booking_id: int,
    user: User = Depends(get_current_user),
    service: BookingService = Depends(get_booking_service),
):
    return _to_response(service.cancel(user.id, booking_id), service)