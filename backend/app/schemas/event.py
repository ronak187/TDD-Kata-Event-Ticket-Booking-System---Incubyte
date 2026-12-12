from decimal import Decimal
from typing import Annotated

from pydantic import (
    AwareDatetime,
    BaseModel,
    Field,
    PlainSerializer,
    StringConstraints,
    model_validator,
)

# Event codes are normalised to upper case so "evt-1" and "EVT-1" are the same code.
Code = Annotated[
    str,
    StringConstraints(strip_whitespace=True, to_upper=True, min_length=1, max_length=50, pattern=r"^[A-Za-z0-9_-]+$"),
]
Name = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=200)]
Category = Annotated[
    str, StringConstraints(strip_whitespace=True, to_lower=True, min_length=1, max_length=50)
]
Price = Annotated[Decimal, Field(ge=0, max_digits=10, decimal_places=2)]
# Decimal is serialised as a string by default; the frontend wants a number.
JsonPrice = Annotated[Decimal, PlainSerializer(float, return_type=float, when_used="json")]


class EventCreate(BaseModel):
    code: Code
    name: Name
    venue: Name
    category: Category
    starts_at: AwareDatetime  # must carry a timezone, e.g. 2030-05-01T18:00:00+05:30
    price: Price
    seats_available: int = Field(ge=0, strict=True)
    ends_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def end_after_start(self):
        if self.ends_at is not None and self.ends_at <= self.starts_at:
            raise ValueError("ends_at must be after starts_at")
        return self


class EventUpdate(BaseModel):
    """Partial update. Seats are changed only via the add-seats endpoint and bookings,
    so they can't be silently overwritten here."""

    code: Code | None = None
    name: Name | None = None
    venue: Name | None = None
    category: Category | None = None
    starts_at: AwareDatetime | None = None
    price: Price | None = None
    ends_at: AwareDatetime | None = None

    @model_validator(mode="after")
    def at_least_one_field_and_no_nulls(self):
        if not self.model_fields_set:
            raise ValueError("Provide at least one field to update")
        for field in self.model_fields_set - {"ends_at"}:  # ends_at may be cleared with null
            if getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class EventResponse(BaseModel):
    id: int
    code: str
    name: str
    venue: str
    category: str
    starts_at: AwareDatetime
    price: JsonPrice
    seats_available: int
    ends_at: AwareDatetime | None
    created_at: AwareDatetime
    updated_at: AwareDatetime

    model_config = {"from_attributes": True}
    
class AddSeatsRequest(BaseModel):
    seats: int = Field(strict=True, ge=1, le=1_000_000)