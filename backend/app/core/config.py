"""Application configuration loaded from environment variables."""

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

# Resolve backend/.env regardless of the current working directory.
ENV_FILE_PATH = Path(__file__).resolve().parents[2] / ".env"


class Settings(BaseSettings):
    """Typed settings loaded from environment variables and optional .env file."""

    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH,
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # App metadata
    app_name: str = "FoodLoop API"
    app_version: str = "0.1.0"
    environment: str = "development"

    # CORS - comma-separated list of allowed frontend origins
    cors_origins: str = "http://localhost:5173"

    # Authentication (populated from .env starting in Phase 1; never hardcoded)
    jwt_secret_key: str = ""
    jwt_algorithm: str = "HS256"
    jwt_access_token_expire_minutes: int = 60

    # Initial admin seed values (populated from .env starting in Phase 1)
    admin_name: str = ""
    admin_email: str = ""
    admin_password: str = ""

    # Sample data seeding (Phase 3): disabled by default so tests stay empty
    seed_sample_data: bool = False

    # NGO verification guard (Phase 4): false until Phase 8 admin verify is wired up
    require_verified_ngo: bool = False

    @property
    def cors_origins_list(self) -> list[str]:
        """Return CORS origins as a cleaned list of URLs."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Return a cached Settings instance."""
    return Settings()


settings = get_settings()
