import datetime as dt

from pydantic import AwareDatetime, BaseModel


class StatsTotals(BaseModel):
    revenue: float
    tickets_sold: int
    confirmed_bookings: int
    cancelled_bookings: int
    cancellation_rate: float  # 0..1, cancelled / (confirmed + cancelled)
    upcoming_events: int
    seats_available: int
    sold_out_events: int


class DailyPoint(BaseModel):
    date: dt.date
    bookings: int
    tickets: int
    revenue: float


class TopEvent(BaseModel):
    id: int
    code: str
    name: str
    category: str
    tickets_sold: int
    revenue: float


class CategoryRevenue(BaseModel):
    category: str
    revenue: float
    tickets: int


class CapacityItem(BaseModel):
    id: int
    code: str
    name: str
    category: str
    starts_at: AwareDatetime
    tickets_sold: int
    seats_available: int
    capacity: int  # tickets sold + seats still available
    fill_rate: float  # 0..1


class AdminStatsResponse(BaseModel):
    generated_at: AwareDatetime
    days: int
    totals: StatsTotals
    daily: list[DailyPoint]
    top_events: list[TopEvent]
    revenue_by_category: list[CategoryRevenue]
    upcoming_capacity: list[CapacityItem]