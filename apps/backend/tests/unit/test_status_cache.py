import json
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest

from app.db.enums import OperationalStatus
from app.services.status_cache import DEFAULT_TTL_SECONDS, KEY_PREFIX, EquipmentStatusCache
from tests.fakes import FakeRedis

MOMENT = datetime(2026, 11, 15, 12, 0, tzinfo=UTC)


def _equipment(id_equipment: int = 1, status: OperationalStatus = OperationalStatus.faulty):
    return SimpleNamespace(id_equipment=id_equipment, operational_status=status, status_date=MOMENT)


def test_guarda_y_lee_con_caducidad() -> None:
    redis = FakeRedis()
    cache = EquipmentStatusCache(redis)
    cache.store(_equipment(5))
    assert redis.ttls[f"{KEY_PREFIX}5"] == DEFAULT_TTL_SECONDS
    entry = cache.get(5)
    assert entry is not None
    assert entry.id_equipment == 5
    assert entry.operational_status is OperationalStatus.faulty
    assert entry.status_date == MOMENT
    assert entry.source == "cache"


def test_clave_es_el_id_del_equipo() -> None:
    redis = FakeRedis()
    EquipmentStatusCache(redis).store(_equipment(42))
    assert list(redis.data) == ["equipment:status:42"]


def test_ausente_devuelve_none() -> None:
    assert EquipmentStatusCache(FakeRedis()).get(1) is None


def test_invalidar_borra_la_entrada() -> None:
    cache = EquipmentStatusCache(FakeRedis())
    cache.store(_equipment(1))
    cache.invalidate(1)
    assert cache.get(1) is None


def test_lectura_multiple_devuelve_solo_los_presentes_con_una_consulta() -> None:
    redis = FakeRedis()
    cache = EquipmentStatusCache(redis)
    cache.store(_equipment(1))
    cache.store(_equipment(3, OperationalStatus.stopped))
    before = redis.calls
    found = cache.get_many([1, 2, 3])
    assert redis.calls == before + 1
    assert sorted(found) == [1, 3]
    assert found[3].operational_status is OperationalStatus.stopped
    assert cache.get_many([]) == {}


@pytest.mark.parametrize(
    "garbage",
    [
        "no es json",
        "{}",
        json.dumps({"id_equipment": 1, "operational_status": "roto", "status_date": "x"}),
        "[1]",
    ],
)
def test_un_valor_danado_se_trata_como_ausente(garbage: str) -> None:
    redis = FakeRedis()
    redis.data[f"{KEY_PREFIX}1"] = garbage
    cache = EquipmentStatusCache(redis)
    assert cache.get(1) is None
    assert cache.get_many([1]) == {}


def test_si_redis_cae_nada_lanza_excepcion() -> None:
    redis = FakeRedis()
    cache = EquipmentStatusCache(redis)
    cache.store(_equipment(1))
    redis.down = True
    assert cache.get(1) is None
    assert cache.get_many([1]) == {}
    cache.store(_equipment(2))
    cache.invalidate(1)
    redis.down = False
    # Lo guardado antes de la caída sigue ahí; lo que se intentó guardar caído no se guardó.
    assert cache.get(1) is not None
    assert cache.get(2) is None
