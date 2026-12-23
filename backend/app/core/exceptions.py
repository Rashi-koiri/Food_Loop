"""Custom application exceptions and global FastAPI exception handlers."""

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.responses import error_response

logger = logging.getLogger(__name__)


class AppException(Exception):
    """Base exception for expected business-rule or API errors."""

    def __init__(
        self,
        message: str,
        status_code: int = 400,
        errors: list[Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.errors = errors if errors is not None else [message]
        self.headers = headers


class BadRequestException(AppException):
    """Raised when a request violates a business rule (HTTP 400)."""

    def __init__(self, message: str = "Bad request", errors: list[Any] | None = None) -> None:
        super().__init__(message=message, status_code=400, errors=errors)


class UnauthorizedException(AppException):
    """Raised when authentication is missing, invalid, or expired (HTTP 401)."""

    def __init__(
        self,
        message: str = "Authentication required",
        errors: list[Any] | None = None,
        headers: dict[str, str] | None = None,
    ) -> None:
        super().__init__(
            message=message,
            status_code=401,
            errors=errors,
            headers=headers or {"WWW-Authenticate": "Bearer"},
        )


class ForbiddenException(AppException):
    """Raised when an authenticated user lacks permission (HTTP 403)."""

    def __init__(self, message: str = "Permission denied", errors: list[Any] | None = None) -> None:
        super().__init__(message=message, status_code=403, errors=errors)


class NotFoundException(AppException):
    """Raised when a requested resource does not exist (HTTP 404)."""

    def __init__(self, message: str = "Resource not found", errors: list[Any] | None = None) -> None:
        super().__init__(message=message, status_code=404, errors=errors)


class ConflictException(AppException):
    """Raised when a request conflicts with current resource state (HTTP 409)."""

    def __init__(self, message: str = "Conflict", errors: list[Any] | None = None) -> None:
        super().__init__(message=message, status_code=409, errors=errors)


def _format_validation_error(err: dict[str, Any]) -> dict[str, str]:
    """Convert a Pydantic validation error into a readable field/message dict."""
    raw_loc = [str(part) for part in err.get("loc", [])]
    # Drop the leading source label ("body", "query", "path", "header") for cleaner field names.
    if raw_loc and raw_loc[0] in {"body", "query", "path", "header"}:
        raw_loc = raw_loc[1:]
    field = ".".join(raw_loc) if raw_loc else "request"
    msg = err.get("msg", "Invalid value")
    if msg.startswith("Value error, "):
        msg = msg[len("Value error, ") :]
    return {"field": field, "message": msg}


def register_exception_handlers(app: FastAPI) -> None:
    """Attach global exception handlers so all errors use the standard JSON format."""

    @app.exception_handler(AppException)
    async def handle_app_exception(_request: Request, exc: AppException) -> JSONResponse:
        return error_response(
            message=exc.message,
            errors=exc.errors,
            status_code=exc.status_code,
            headers=exc.headers,
        )

    @app.exception_handler(StarletteHTTPException)
    async def handle_http_exception(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
        detail = str(exc.detail) if exc.detail is not None else "HTTP error"
        return error_response(
            message=detail,
            errors=[detail],
            status_code=exc.status_code,
            headers=exc.headers,
        )

    @app.exception_handler(RequestValidationError)
    async def handle_validation_exception(
        _request: Request,
        exc: RequestValidationError,
    ) -> JSONResponse:
        formatted_errors = [_format_validation_error(err) for err in exc.errors()]
        return error_response(
            message="Validation failed. Please check the submitted fields.",
            errors=formatted_errors,
            status_code=422,
        )

    @app.exception_handler(Exception)
    async def handle_unexpected_exception(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Unhandled server error: %s", exc)
        return error_response(
            message="An unexpected server error occurred.",
            errors=["Internal server error"],
            status_code=500,
        )
