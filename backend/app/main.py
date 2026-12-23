"""Main FastAPI application entry point for FoodLoop."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.exceptions import register_exception_handlers
from app.routers.health import router as health_router


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Backend API for FoodLoop, a surplus-food redistribution platform.",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # Allow the React frontend dev server (and any env-configured origins) to call this API.
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Register global handlers so every error follows the standard JSON response format.
    register_exception_handlers(application)

    # Register API routers.
    application.include_router(health_router)

    return application


app = create_app()
