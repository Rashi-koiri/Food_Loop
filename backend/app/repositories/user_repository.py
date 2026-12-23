"""User repository interface and temporary in-memory implementation."""

from abc import abstractmethod
from copy import deepcopy
from typing import Optional

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.auth import UserInDB


class UserRepository(BaseRepository[UserInDB]):
    """Repository interface for user records (replaceable by MySQL later)."""

    @abstractmethod
    def get_by_email(self, email: str) -> Optional[UserInDB]:
        """Return the user with the matching email (case-insensitive), or None."""


class InMemoryUserRepository(InMemoryRepository[UserInDB], UserRepository):
    """Thread-safe in-memory user repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")

    def get_by_email(self, email: str) -> Optional[UserInDB]:
        """Find a user by email address (case-insensitive)."""
        normalized = email.strip().lower()
        with self._lock:
            for user in self._store.values():
                if user.email.lower() == normalized:
                    return deepcopy(user)
            return None
