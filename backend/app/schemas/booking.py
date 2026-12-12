from pydantic import AwareDatetime, BaseModel, Field

from app.models.booking import BookingStatus
from app.schemas.event import JsonPrice


class BookRequest(BaseModel):
    # strict: "2", 2.0 and true are rejected; only a real whole number >= 1 passes.
    tickets: int = Field(strict=True, ge=1)


class BookingEvent(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    starts_at: AwareDatetime

    model_config = {"from_attributes": True}


class BookingResponse(BaseModel):
    id: int
    user_id: int
    tickets: int
    total_price: JsonPrice
    status: BookingStatus
    booked_at: AwareDatetime
    cancelled_at: AwareDatetime | None
    can_cancel: bool = False
    event: BookingEvent

    model_config = {"from_attributes": True}