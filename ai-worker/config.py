from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # PostgreSQL (pgvector)
    POSTGRES_HOST: str = "postgres"
    POSTGRES_PORT: int = 5432
    POSTGRES_DB: str = "devdoc"
    POSTGRES_USER: str = "postgres"
    POSTGRES_PASSWORD: str = "postgres"

    # AWS S3
    AWS_REGION: str = "ap-northeast-2"
    AWS_S3_BUCKET: str = ""
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""

    # LLM API (LG AI Research k-exaone_v2.5 - OpenAI 호환)
    EXAONE_API_BASE: str = "https://api.exaone.ai/v1"
    EXAONE_API_KEY: str = ""
    EXAONE_MODEL: str = "k-exaone_v2.5"

    # Embedding & Vector Store
    EMBEDDING_MODEL: str = "jhgan/ko-sroberta-multitask"
    COLLECTION_NAME: str = "devdoc_embeddings"

    model_config = SettingsConfigDict(env_file="../.env", extra="ignore")

    @property
    def postgres_connection_url(self) -> str:
        return (
            f"postgresql+psycopg://{self.POSTGRES_USER}:{self.POSTGRES_PASSWORD}"
            f"@{self.POSTGRES_HOST}:{self.POSTGRES_PORT}/{self.POSTGRES_DB}"
        )


@lru_cache
def get_settings() -> Settings:
    return Settings()
