"""Standardized JSON response helpers for all FoodLoop API endpoints."""

from typing import Any

from fastapi.encoders import jsonable_encoder
from fastapi.responses import JSONResponse


def success_response(
    data: Any = None,
    message: str = "Success",
    status_code: int = 200,
) -> JSONResponse:
    """Build a standard success response.

    Format: {"success": true, "message": "...", "data": ...}
    """
    return JSONResponse(
        status_code=status_code,
        content={
            "success": True,
            "message": message,
            "data": jsonable_encoder(data),
        },
    )


def error_response(
    message: str = "An error occurred",
    errors: list[Any] | None = None,
    status_code: int = 400,
    headers: dict[str, str] | None = None,
) -> JSONResponse:
    """Build a standard error response.

    Format: {"success": false, "message": "...", "errors": [...]}
    """
    return JSONResponse(
        status_code=status_code,
        headers=headers,
        content={
            "success": False,
            "message": message,
            "errors": jsonable_encoder(errors if errors is not None else []),
        },
    )
