from __future__ import annotations

from functools import lru_cache
from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    APP_NAME: str = "TwinSense AI"
    ENVIRONMENT: str = "development"
    SECRET_KEY: str = "twinsense-dev-secret-key-change-in-production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440

    MONGO_URI: str = "mongodb://localhost:27017"
    MONGO_DB_NAME: str = "twinsense_ai"

    CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    MODEL_DIR: str = str(Path(__file__).resolve().parent / "ml" / "artifacts")
    RANDOM_SEED: int = 42

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    class Config:
        env_file = ".env"
        extra = "ignore"


@lru_cache
def get_settings() -> Settings:
    return Settings()

