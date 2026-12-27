"""Tracking history repository interface and temporary in-memory implementation."""

from abc import abstractmethod
from copy import deepcopy

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.tracking import TrackingHistoryEntry


class TrackingRepository(BaseRepository[TrackingHistoryEntry]):
    """Repository interface for tracking history entries (replaceable by MySQL later)."""

    @abstractmethod
    def list_by_match(self, match_id: str) -> list[TrackingHistoryEntry]:
        """Return all history entries for a match, ordered oldest to newest."""


class InMemoryTrackingRepository(InMemoryRepository[TrackingHistoryEntry], TrackingRepository):
    """Thread-safe in-memory tracking history repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")

    def list_by_match(self, match_id: str) -> list[TrackingHistoryEntry]:
        with self._lock:
            items = [deepcopy(e) for e in self._store.values() if e.match_id == match_id]
        items.sort(key=lambda e: e.timestamp)
        return items
