"""User profile business rules (view and update own profile)."""

from typing import Any

from app.core.exceptions import AppException, NotFoundException
from app.repositories.user_repository import UserRepository
from app.schemas.auth import UserResponse, UserRole
from app.schemas.user import UpdateProfileRequest
from app.services.auth_service import to_user_response

EDITABLE_PROFILE_FIELDS = (
    "name",
    "phone",
    "address",
    "organization_name",
    "organization_address",
    "registration_number",
    "latitude",
    "longitude",
)
NON_NULLABLE_PROFILE_FIELDS = {"name", "phone", "address"}


class UserService:
    """Handles reading and updating the authenticated user's profile."""

    def __init__(self, user_repo: UserRepository) -> None:
        self._user_repo = user_repo

    def get_profile(self, user_id: str) -> UserResponse:
        """Return the safe public profile for a user ID."""
        user = self._user_repo.get_by_id(user_id)
        if user is None:
            raise NotFoundException("User account not found.")
        return to_user_response(user)

    def update_profile(self, user_id: str, payload: UpdateProfileRequest) -> UserResponse:
        """Update allowed fields on the user's own profile.

        Enforces the Phase 2 Frontend Contract:
        - If email is included and matches current email (case-insensitive), ignore it.
        - If email is included and differs (or is null), return 422 "Email cannot be changed".
        - Required fields (name, phone, address) cannot be cleared to null.
        - NGO accounts cannot clear organization_name to empty/null.
        """
        current = self._user_repo.get_by_id(user_id)
        if current is None:
            raise NotFoundException("User account not found.")

        fields_set = payload.model_fields_set

        # Email rule
        if "email" in fields_set:
            if payload.email is None or payload.email.strip().lower() != current.email.lower():
                raise AppException(
                    message="Email cannot be changed",
                    status_code=422,
                    errors=[{"field": "email", "message": "Email cannot be changed"}],
                )

        validation_errors: list[dict[str, str]] = []
        updates: dict[str, Any] = {}

        for field_name in EDITABLE_PROFILE_FIELDS:
            if field_name not in fields_set:
                continue
            value = getattr(payload, field_name)
            if field_name in NON_NULLABLE_PROFILE_FIELDS and value is None:
                validation_errors.append(
                    {"field": field_name, "message": f"{field_name} cannot be null."}
                )
                continue
            if field_name == "organization_name" and current.role == UserRole.NGO and not value:
                validation_errors.append(
                    {
                        "field": "organization_name",
                        "message": "organization_name cannot be empty for NGO accounts.",
                    }
                )
                continue
            updates[field_name] = value

        if validation_errors:
            raise AppException(
                message="Validation failed. Please check the submitted fields.",
                status_code=422,
                errors=validation_errors,
            )

        if not updates:
            return to_user_response(current)

        updated_user = current.model_copy(update=updates)
        saved = self._user_repo.update(user_id, updated_user)
        if saved is None:
            raise NotFoundException("User account not found.")
        return to_user_response(saved)
