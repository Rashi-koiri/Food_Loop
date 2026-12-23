"""Thread-safe in-memory repository implementation for temporary storage."""

from copy import deepcopy
from threading import RLock
from typing import Any, Optional, TypeVar

from app.repositories.base import BaseRepository

T = TypeVar("T")


class InMemoryRepository(BaseRepository[T]):
    """Dictionary-backed repository implementing BaseRepository.

    Uses deep copies on reads and writes so external mutations cannot
    silently change stored records (behaving more like a real database).
    Uses a reentrant lock so concurrent updates stay safe.
    """

    def __init__(self, id_field: str = "id") -> None:
        self._id_field = id_field
        self._store: dict[str, T] = {}
        self._lock = RLock()

    def _extract_id(self, item: Any) -> str:
        """Read the record ID from either a dict or an object/model."""
        if isinstance(item, dict):
            if self._id_field not in item or item[self._id_field] is None:
                raise ValueError(f"Item is missing required id field '{self._id_field}'.")
            return str(item[self._id_field])

        value = getattr(item, self._id_field, None)
        if value is None:
            raise ValueError(f"Item is missing required id field '{self._id_field}'.")
        return str(value)

    def get_by_id(self, item_id: str) -> Optional[T]:
        """Return a copy of the item with the given ID, or None."""
        with self._lock:
            item = self._store.get(str(item_id))
            return deepcopy(item) if item is not None else None

    def list_all(self) -> list[T]:
        """Return copies of all stored items."""
        with self._lock:
            return [deepcopy(item) for item in self._store.values()]

    def create(self, item: T) -> T:
        """Store a new item. Raises ValueError if its ID already exists."""
        item_id = self._extract_id(item)
        with self._lock:
            if item_id in self._store:
                raise ValueError(f"Item with id '{item_id}' already exists.")
            stored = deepcopy(item)
            self._store[item_id] = stored
            return deepcopy(stored)

    def update(self, item_id: str, item: T) -> Optional[T]:
        """Replace an existing item by ID, or return None if not found."""
        key = str(item_id)
        with self._lock:
            if key not in self._store:
                return None
            stored = deepcopy(item)
            self._store[key] = stored
            return deepcopy(stored)

    def delete(self, item_id: str) -> bool:
        """Delete an item by ID and return whether a record was removed."""
        with self._lock:
            return self._store.pop(str(item_id), None) is not None

    def clear(self) -> None:
        """Remove all stored items."""
        with self._lock:
            self._store.clear()
