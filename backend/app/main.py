"""Main FastAPI application entry point for FoodLoop."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import get_settings, settings
from app.core.dependencies import get_user_repository
from app.core.exceptions import register_exception_handlers
from app.routers.auth import router as auth_router
from app.routers.health import router as health_router
from app.routers.users import router as users_router
from app.services.auth_service import AuthService


@asynccontextmanager
async def lifespan(application: FastAPI) -> AsyncIterator[None]:
    """Run startup tasks (seed initial ADMIN from environment variables)."""
    repo_provider = application.dependency_overrides.get(get_user_repository, get_user_repository)
    settings_provider = application.dependency_overrides.get(get_settings, get_settings)
    auth_service = AuthService(user_repo=repo_provider(), app_settings=settings_provider())
    auth_service.seed_initial_admin()
    yield


def create_app() -> FastAPI:
    """Create and configure the FastAPI application instance."""
    application = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="Backend API for FoodLoop, a surplus-food redistribution platform.",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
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
    application.include_router(auth_router)
    application.include_router(users_router)

    return application


app = create_app()
