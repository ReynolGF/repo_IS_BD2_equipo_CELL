import pytest

from app.core.config import Settings, get_settings


def _settings(**values: str) -> Settings:
    """Crea ajustes ignorando los .env reales, para que la prueba no dependa de la máquina."""
    return Settings(_env_file=None, **values)  # type: ignore[call-arg]


def test_cors_origins_se_separa_por_comas_y_limpia_espacios() -> None:
    settings = _settings(cors_origins=" http://a.com , http://b.com ,, ")
    assert settings.cors_origins_list == ["http://a.com", "http://b.com"]


def test_cors_origins_por_defecto_incluye_puertos_del_frontend() -> None:
    assert "http://localhost:5173" in _settings().cors_origins_list


@pytest.mark.parametrize("prefix", ["postgresql://", "postgres://"])
def test_url_de_postgres_se_normaliza_al_driver_psycopg(prefix: str) -> None:
    settings = _settings(sql_database_url=f"{prefix}u:p@host:5432/db")
    assert settings.sql_database_url == "postgresql+psycopg://u:p@host:5432/db"


def test_url_que_ya_indica_driver_no_se_modifica() -> None:
    url = "postgresql+psycopg://u:p@host:5432/db"
    assert _settings(sql_database_url=url).sql_database_url == url


def test_las_variables_de_entorno_usan_los_alias_del_proyecto(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("POSTGRES_DATABASE_URL", "postgresql://a:b@db:5432/x")
    monkeypatch.setenv("MONGO_DB_URL", "mongodb://mongo:27017")
    monkeypatch.setenv("MONGO_DB_NAME", "otra")
    monkeypatch.setenv("ACCESS_TOKEN_EXPIRE_MINUTES", "15")
    settings = _settings()
    assert settings.sql_database_url == "postgresql+psycopg://a:b@db:5432/x"
    assert settings.mongo_db_url == "mongodb://mongo:27017"
    assert settings.mongo_db_name == "otra"
    assert settings.access_token_expire_minutes == 15


def test_get_settings_devuelve_siempre_la_misma_instancia() -> None:
    assert get_settings() is get_settings()


def test_en_desarrollo_se_admite_la_clave_por_defecto() -> None:
    assert _settings(app_env="development").secret_key == "change_this_secret_key"


@pytest.mark.parametrize("env", ["production", "staging", "Production"])
def test_fuera_de_desarrollo_se_rechaza_la_clave_por_defecto_o_corta(env: str) -> None:
    with pytest.raises(ValueError, match="SECRET_KEY"):
        _settings(app_env=env)
    with pytest.raises(ValueError, match="SECRET_KEY"):
        _settings(app_env=env, secret_key="corta")


def test_fuera_de_desarrollo_se_admite_una_clave_larga() -> None:
    key = "x" * 40
    assert _settings(app_env="production", secret_key=key).secret_key == key
