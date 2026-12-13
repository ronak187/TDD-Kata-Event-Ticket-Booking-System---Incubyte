from fastapi import APIRouter, Depends, Query

from app.api.deps import get_stats_service, require_admin
from app.schemas.stats import AdminStatsResponse
from app.services.stats_service import StatsService

# require_admin builds on get_current_user: no token -> 401, regular user -> 403.
router = APIRouter(prefix="/api/admin", tags=["admin"], dependencies=[Depends(require_admin)])


@router.get("/stats", response_model=AdminStatsResponse)
def get_stats(
    days: int = Query(30, ge=7, le=90, description="Length of the bookings-over-time window"),
    service: StatsService = Depends(get_stats_service),
):
    return service.admin_stats(days)