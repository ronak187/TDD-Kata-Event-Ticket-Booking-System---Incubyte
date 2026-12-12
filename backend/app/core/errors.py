class DomainError(Exception):
    """Base class for business-rule errors; mapped to HTTP responses in main.py."""
    status_code = 400
    message = "Bad request"

    def __init__(self, message: str | None = None):
        super().__init__(message or self.message)
        self.message = message or self.message


class EmailAlreadyRegistered(DomainError):
    status_code = 409
    message = "A user with this email already exists"


class InvalidCredentials(DomainError):
    status_code = 401
    message = "Invalid email or password"


class InvalidToken(DomainError):
    status_code = 401
    message = "Invalid or expired token"


class Forbidden(DomainError):
    status_code = 403
    message = "You do not have permission to perform this action"
    
    
## Event Exceptions 
class EventNotFound(DomainError):
    status_code = 404
    message = "Event not found"


class DuplicateEventCode(DomainError):
    status_code = 409
    message = "An event with this code already exists"


class InvalidSearchFilter(DomainError):
    status_code = 400
    message = "Invalid search filter"

class InvalidEventDates(DomainError):
    status_code = 422
    message = "Event end time must be after its start time"
    
    
## Bookings
class InvalidTicketCount(DomainError):
    status_code = 422
    message = "Tickets must be a whole number of at least 1"


class InvalidSeatCount(DomainError):
    status_code = 422
    message = "Seats must be a whole number of at least 1"


class InsufficientSeats(DomainError):
    status_code = 409

    def __init__(self, available: int):
        super().__init__(
            "This event is sold out" if available == 0 else f"Only {available} seat(s) available"
        )
        self.available = available


class EventAlreadyStarted(DomainError):
    status_code = 409
    message = "This event has already started"


class BookingNotFound(DomainError):
    status_code = 404
    message = "Booking not found"


class BookingAlreadyCancelled(DomainError):
    status_code = 409
    message = "This booking has already been cancelled"


class CancellationWindowClosed(DomainError):
    status_code = 409
    message = "Bookings cannot be cancelled after the event has started"


class EventHasBookings(DomainError):
    status_code = 409
    message = "This event has bookings and cannot be deleted"