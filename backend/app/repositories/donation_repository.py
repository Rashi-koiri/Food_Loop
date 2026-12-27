"""Donation repository interface and temporary in-memory implementation."""

from app.repositories.base import BaseRepository
from app.repositories.in_memory import InMemoryRepository
from app.schemas.donation import DonationInDB


class DonationRepository(BaseRepository[DonationInDB]):
    """Repository interface for donation records (replaceable by MySQL later)."""


class InMemoryDonationRepository(InMemoryRepository[DonationInDB], DonationRepository):
    """Thread-safe in-memory donation repository."""

    def __init__(self) -> None:
        super().__init__(id_field="id")
