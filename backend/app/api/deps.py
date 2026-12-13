from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.errors import Forbidden, InvalidToken
from app.core.security import decode_access_token
from app.models.user import User, UserRole
from app.repositories.user_repo import UserRepository
from app.services.auth_service import AuthService

bearer_scheme = HTTPBearer(auto_error=False)  # we raise our own 401 instead of FastAPI's 403


def get_auth_service(db: Session = Depends(get_db)) -> AuthService:
    return AuthService(UserRepository(db))


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if credentials is None:
        raise InvalidToken("Authentication required")
    payload = decode_access_token(credentials.credentials)
    user = UserRepository(db).get_by_id(int(payload["sub"]))
    if user is None:
        raise InvalidToken()
    return user


def require_admin(user: User = Depends(get_current_user)) -> User:
    if user.role != UserRole.ADMIN:
        raise Forbidden("Admin access required")
    return user



## Events

from app.repositories.event_repo import EventRepository
from app.services.event_service import EventService


def get_event_service(db: Session = Depends(get_db)) -> EventService:
    return EventService(EventRepository(db))


## Bookings

from app.repositories.booking_repo import BookingRepository
from app.services.booking_service import BookingService


def get_booking_service(db: Session = Depends(get_db)) -> BookingService:
    return BookingService(BookingRepository(db), EventRepository(db))


## Stats

from app.repositories.stats_repo import StatsRepository
from app.services.stats_service import StatsService


def get_stats_service(db: Session = Depends(get_db)) -> StatsService:
    return StatsService(StatsRepository(db))