from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import auth, events, bookings, admin
from app.core.errors import DomainError
from app.core.config import settings

app = FastAPI(title="Event Ticket Booking API")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)
app.include_router(admin.router)


# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.default_cors_origins.split(",") if o.strip()],
    allow_credentials=False,  # the token travels in the Authorization header, not cookies
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
def home():
    return {
        "message" : "Swagger: {Current URL}/docs"
    }

@app.get("/health")
def health():
    return {"status": "Healthy"}

@app.exception_handler(DomainError)
async def domain_error_handler(request: Request, exc: DomainError):
    return JSONResponse(status_code=exc.status_code, content={"detail": exc.message})