"""Health check route."""

from fastapi import APIRouter
from fastapi.responses import JSONResponse

from app.core.config import settings
from app.core.responses import success_response

router = APIRouter(prefix="/api", tags=["Health"])


@router.get("/health", summary="Check if the API server is running")
def health_check() -> JSONResponse:
    """Return basic service status and app metadata."""
    return success_response(
        message="FoodLoop API is running",
        data={
            "status": "healthy",
            "app": settings.app_name,
            "version": settings.app_version,
            "environment": settings.environment,
        },
    )
