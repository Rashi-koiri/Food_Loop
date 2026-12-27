"""Notification repository interface and temporary in-memory implementation."""

from abc import abstractmethod
from copy import deepcopy

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.notification import NotificationInDB


class NotificationRepository(BaseRepository[NotificationInDB]):
    """Repository interface for notifications (replaceable by MySQL later)."""

    @abstractmethod
    def list_by_user(self, user_id: str, unread_only: bool = False) -> list[NotificationInDB]:
        """Return notifications for a user, ordered newest first."""

    @abstractmethod
    def exists_by_dedupe_key(self, dedupe_key: str) -> bool:
        """Return True if a notification with this internal dedupe_key already exists."""

    @abstractmethod
    def mark_all_read_for_user(self, user_id: str) -> int:
        """Mark all unread notifications for a user as read and return how many changed."""


class InMemoryNotificationRepository(
    InMemoryRepository[NotificationInDB], NotificationRepository
):
    """Thread-safe in-memory notification repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")

    def list_by_user(self, user_id: str, unread_only: bool = False) -> list[NotificationInDB]:
        with self._lock:
            # Reverse insertion order first so ties on created_at stay newest-first.
            items = [
                deepcopy(item)
                for item in reversed(list(self._store.values()))
                if item.user_id == user_id and (not unread_only or not item.is_read)
            ]
        items.sort(key=lambda n: n.created_at, reverse=True)
        return items

    def exists_by_dedupe_key(self, dedupe_key: str) -> bool:
        with self._lock:
            return any(item.dedupe_key == dedupe_key for item in self._store.values())

    def mark_all_read_for_user(self, user_id: str) -> int:
        updated_count = 0
        with self._lock:
            for item_id, item in list(self._store.items()):
                if item.user_id == user_id and not item.is_read:
                    self._store[item_id] = item.model_copy(update={"is_read": True})
                    updated_count += 1
        return updated_count
