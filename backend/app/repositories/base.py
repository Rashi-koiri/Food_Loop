"""Abstract base repository interface.

Services depend on this interface rather than a specific storage backend.
Later, a MySQL repository can implement these exact methods and replace
the in-memory repository without changing routes or services.
"""

from abc import ABC, abstractmethod
from typing import Generic, Optional, TypeVar

T = TypeVar("T")


class BaseRepository(ABC, Generic[T]):
    """Generic CRUD contract for data repositories."""

    @abstractmethod
    def get_by_id(self, item_id: str) -> Optional[T]:
        """Return the item with the given ID, or None if not found."""

    @abstractmethod
    def list_all(self) -> list[T]:
        """Return all stored items."""

    @abstractmethod
    def create(self, item: T) -> T:
        """Save and return a new item."""

    @abstractmethod
    def update(self, item_id: str, item: T) -> Optional[T]:
        """Replace an existing item by ID and return it, or None if missing."""

    @abstractmethod
    def delete(self, item_id: str) -> bool:
        """Delete an item by ID. Return True if deleted, False if not found."""

    @abstractmethod
    def clear(self) -> None:
        """Remove all stored items (useful for resetting state in tests)."""
