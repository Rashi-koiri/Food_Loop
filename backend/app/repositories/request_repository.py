"""NGO request repository interface and temporary in-memory implementation."""

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.request import NgoRequestInDB


class RequestRepository(BaseRepository[NgoRequestInDB]):
    """Repository interface for NGO food-need requests (replaceable by MySQL later)."""


class InMemoryRequestRepository(InMemoryRepository[NgoRequestInDB], RequestRepository):
    """Thread-safe in-memory NGO request repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")
