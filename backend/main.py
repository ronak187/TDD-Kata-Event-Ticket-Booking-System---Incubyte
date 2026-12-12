from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import auth, events, bookings
from app.core.errors import DomainError

app = FastAPI(title="Event Ticket Booking API")
app.include_router(auth.router)
app.include_router(events.router)
app.include_router(bookings.router)


# Allow React frontend to communicate with backend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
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