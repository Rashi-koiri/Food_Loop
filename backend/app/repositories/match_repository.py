"""Match repository interface and temporary in-memory implementation."""

from abc import abstractmethod
from copy import deepcopy
from typing import Optional

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.match import MatchInDB


class MatchRepository(BaseRepository[MatchInDB]):
    """Repository interface for match records (replaceable by MySQL later)."""

    @abstractmethod
    def find_by_pair(self, donation_id: str, request_id: str) -> Optional[MatchInDB]:
        """Return the existing match for a (donation_id, request_id) pair, or None."""

    @abstractmethod
    def list_by_donation(self, donation_id: str) -> list[MatchInDB]:
        """Return all matches linked to a donation."""

    @abstractmethod
    def list_by_ngo(self, ngo_id: str) -> list[MatchInDB]:
        """Return all matches belonging to an NGO."""

    @abstractmethod
    def list_by_donor(self, donor_id: str) -> list[MatchInDB]:
        """Return all matches belonging to a donor."""


class InMemoryMatchRepository(InMemoryRepository[MatchInDB], MatchRepository):
    """Thread-safe in-memory match repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")

    def find_by_pair(self, donation_id: str, request_id: str) -> Optional[MatchInDB]:
        with self._lock:
            for match in self._store.values():
                if match.donation_id == donation_id and match.request_id == request_id:
                    return deepcopy(match)
            return None

    def list_by_donation(self, donation_id: str) -> list[MatchInDB]:
        with self._lock:
            return [deepcopy(m) for m in self._store.values() if m.donation_id == donation_id]

    def list_by_ngo(self, ngo_id: str) -> list[MatchInDB]:
        with self._lock:
            return [deepcopy(m) for m in self._store.values() if m.ngo_id == ngo_id]

    def list_by_donor(self, donor_id: str) -> list[MatchInDB]:
        with self._lock:
            return [deepcopy(m) for m in self._store.values() if m.donor_id == donor_id]
