from pydantic_settings import BaseSettings, SettingsConfigDict
from functools import lru_cache


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Database
    DATABASE_URL: str = "postgresql+asyncpg://faceauth:faceauth@db:5432/faceauth"

    # JWT
    SECRET_KEY: str = "change-this-in-production-use-openssl-rand-hex-32"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # CORS
    CORS_ORIGINS: list[str] = ["http://localhost:5173", "http://localhost:3000"]

    # Face recognition
    FACE_SIMILARITY_THRESHOLD: float = 0.45   # cosine distance — lower = more similar
    MAX_EMBEDDINGS_PER_EMPLOYEE: int = 10
    MIN_FACE_IMAGES_FOR_REGISTRATION: int = 5

    # Rate limiting
    RATE_LIMIT_LOGIN: str = "10/minute"
    RATE_LIMIT_REGISTER: str = "5/minute"

    # Liveness
    LIVENESS_MIN_FACE_SCORE: float = 0.70
    LIVENESS_MIN_LAPLACIAN_VAR: float = 80.0  # blur threshold

    # Environment
    ENV: str = "development"
    DEBUG: bool = False


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
