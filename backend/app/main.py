import os
import logging

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.exceptions import RequestValidationError
from sqlalchemy.exc import SQLAlchemyError
from dotenv import load_dotenv

load_dotenv()

from app.database import Base, engine
from app.models import models  # noqa: F401 — ensures models are registered
from app.api import (
    auth_routes,
    transaction_routes,
    budget_routes,
    dashboard_routes,
    insights_routes,
)

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("smartbudget")

# Create tables if they don't exist yet (fine for an MVP; use Alembic for
# production migrations).
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="SmartBudget AI",
    description="Personal financial planning and spending insight assistant.",
    version="1.0.0",
)

origins = os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    # exc.errors() can include a "ctx" key holding the raw underlying exception
    # object (e.g. a ValueError from a field_validator), which isn't JSON
    # serializable on its own — so only keep the safe, serializable fields.
    safe_errors = [
        {"loc": e.get("loc"), "msg": e.get("msg"), "type": e.get("type")}
        for e in exc.errors()
    ]
    return JSONResponse(
        status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
        content={"detail": "Invalid request data.", "errors": safe_errors},
    )


@app.exception_handler(SQLAlchemyError)
async def db_exception_handler(request: Request, exc: SQLAlchemyError):
    logger.error("Database error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "A database error occurred. Please try again."},
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.error("Unhandled error: %s", exc)
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"detail": "Something went wrong on our end. Please try again."},
    )


app.include_router(auth_routes.router)
app.include_router(transaction_routes.router)
app.include_router(budget_routes.router)
app.include_router(dashboard_routes.router)
app.include_router(insights_routes.router)


@app.get("/")
def root():
    return {"status": "ok", "service": "SmartBudget AI backend"}


@app.get("/api/health")
def health_check():
    return {"status": "healthy"}
