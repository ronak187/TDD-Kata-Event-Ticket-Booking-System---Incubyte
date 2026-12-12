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