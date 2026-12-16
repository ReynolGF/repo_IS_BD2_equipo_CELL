"""Configuración de la aplicación leída desde variables de entorno."""

from functools import lru_cache
from pathlib import Path
from typing import Self

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def _env_files() -> tuple[str, ...]:
    """Devuelve las rutas de los archivos ``.env`` a leer; el último tiene prioridad.

    Se calculan a partir de la ubicación de este archivo y no del directorio actual, así que
    funcionan igual al ejecutar desde la raíz, desde ``apps/backend`` o desde Alembic.

    - ``<raíz del monorepo>/.env``: el que usa Docker Compose.
    - ``apps/backend/.env``: opcional, para ajustes propios del backend.

    Dentro del contenedor el código vive en ``/code`` y no existe raíz del monorepo; allí las
    variables llegan desde ``docker-compose.yml``.
    """
    parents = Path(__file__).resolve().parents
    backend_dir = parents[2]  # .../apps/backend
    files: list[Path] = []
    if len(parents) > 4:
        files.append(parents[4] / ".env")  # raíz del monorepo
    files.append(backend_dir / ".env")
    return tuple(str(path) for path in files)


DEFAULT_SECRET_KEY = "change_this_secret_key"
MIN_SECRET_LENGTH = 32


class Settings(BaseSettings):
    """Ajustes globales; cada campo se puede sobrescribir con una variable de entorno.

    Las variables de entorno reales ganan a los archivos ``.env``.
    """

    app_name: str = "Sistema de Mantenimiento Industrial"
    # development y test admiten la clave por defecto; cualquier otro valor (production, staging…)
    # exige una clave propia de al menos 32 caracteres.
    app_env: str = Field(default="development", alias="APP_ENV")

    sql_database_url: str = Field(
        default="postgresql+psycopg://postgres:postgres@localhost:5432/sistema_mantenimiento",
        alias="POSTGRES_DATABASE_URL",
    )
    mongo_db_url: str = Field(default="mongodb://localhost:27017", alias="MONGO_DB_URL")
    mongo_db_name: str = Field(default="mantenimiento", alias="MONGO_DB_NAME")
    redis_url: str = Field(default="redis://localhost:6379/0", alias="REDIS_URL")

    secret_key: str = Field(default=DEFAULT_SECRET_KEY, alias="SECRET_KEY")
    algorithm: str = Field(default="HS256", alias="ALGORITHM")
    access_token_expire_minutes: int = Field(default=60, alias="ACCESS_TOKEN_EXPIRE_MINUTES")

    # Orígenes del frontend permitidos por CORS, separados por comas.
    cors_origins: str = Field(
        default="http://localhost:3000,http://localhost:5173", alias="CORS_ORIGINS"
    )

    model_config = SettingsConfigDict(
        env_file=_env_files(),
        extra="ignore",
        populate_by_name=True,
    )

    @field_validator("sql_database_url")
    @classmethod
    def _use_psycopg_driver(cls, value: str) -> str:
        """Fuerza el driver ``psycopg`` (v3) en la URL de PostgreSQL.

        Con una URL ``postgresql://`` SQLAlchemy intenta usar ``psycopg2``, que este proyecto no
        instala, y la conexión falla. Así sirve cualquier forma de escribir la URL.
        """
        for prefix in ("postgresql://", "postgres://"):
            if value.startswith(prefix):
                return "postgresql+psycopg://" + value[len(prefix) :]
        return value

    @model_validator(mode="after")
    def _require_strong_secret_outside_development(self) -> Self:
        """Impide arrancar fuera de desarrollo con la clave por defecto o una clave corta."""
        if self.app_env.lower() not in ("development", "test") and (
            self.secret_key == DEFAULT_SECRET_KEY or len(self.secret_key) < MIN_SECRET_LENGTH
        ):
            raise ValueError(
                f"SECRET_KEY debe ser propia y tener al menos {MIN_SECRET_LENGTH} caracteres "
                f"cuando APP_ENV es «{self.app_env}»"
            )
        return self

    @property
    def cors_origins_list(self) -> list[str]:
        """Devuelve los orígenes CORS permitidos como lista, sin espacios ni vacíos."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    """Devuelve la configuración, creada una sola vez por proceso."""
    return Settings()
