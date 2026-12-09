from collections.abc import Callable
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from redis import Redis
from sqlalchemy import update
from sqlalchemy.orm import Session

from app.db.enums import Occupation, OperationalStatus
from app.models.infrastructure import EquipmentLineMembership, EquipmentSystem, ProductionLine
from app.models.users import User
from app.services.status_cache import DEFAULT_TTL_SECONDS, EquipmentStatusCache
from tests.fakes import FakeRedis

pytestmark = pytest.mark.integration

MakeUser = Callable[..., User]
Headers = Callable[[User], dict[str, str]]


@pytest.fixture
def world(session: Session, make_user: MakeUser) -> SimpleNamespace:
    """Línea con dos equipos y usuarios de cada rol."""
    line = ProductionLine(name="Línea R", production_process="Envasado")
    session.add(line)
    session.flush()
    equipment = []
    for name in ("Bomba", "Prensa"):
        item = EquipmentSystem(name=name)
        session.add(item)
        session.flush()
        session.add(EquipmentLineMembership(id_line=line.id_line, id_equipment=item.id_equipment))
        equipment.append(item)
    session.flush()
    return SimpleNamespace(
        line=line,
        pump=equipment[0],
        press=equipment[1],
        operator=make_user(Occupation.operator),
        tech=make_user(Occupation.technician),
        manager=make_user(Occupation.plant_manager),
        admin=make_user(Occupation.administrator),
    )


def _get(
    client: TestClient, headers: Headers, user: User, equipment: EquipmentSystem
) -> dict[str, Any]:
    response = client.get(f"/equipment/{equipment.id_equipment}/status", headers=headers(user))
    assert response.status_code == 200
    return response.json()


def _put(
    client: TestClient, headers: Headers, user: User, equipment: EquipmentSystem, status: str
) -> Any:
    return client.put(
        f"/equipment/{equipment.id_equipment}/status",
        json={"operational_status": status},
        headers=headers(user),
    )


def test_primera_lectura_va_a_la_base_y_la_siguiente_a_la_cache(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    first = _get(api_client, auth_headers, world.operator, world.pump)
    assert first["source"] == "database"
    assert first["operational_status"] == "operational"
    key = f"equipment:status:{world.pump.id_equipment}"
    assert key in fake_redis.data
    assert fake_redis.ttls[key] == DEFAULT_TTL_SECONDS

    second = _get(api_client, auth_headers, world.operator, world.pump)
    assert second["source"] == "cache"
    assert second["operational_status"] == first["operational_status"]
    assert second["status_date"] == first["status_date"]


def test_todos_los_roles_consultan_el_estado_pero_hay_que_autenticarse(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    for user in (world.operator, world.tech, world.manager, world.admin):
        assert (
            _get(api_client, auth_headers, user, world.pump)["id_equipment"]
            == world.pump.id_equipment
        )
    assert api_client.get(f"/equipment/{world.pump.id_equipment}/status").status_code == 401
    assert (
        api_client.get("/equipment/999999/status", headers=auth_headers(world.admin)).status_code
        == 404
    )


def test_cambiar_el_estado_actualiza_la_cache(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    _get(api_client, auth_headers, world.operator, world.pump)  # llena la caché con "operational"
    changed = _put(api_client, auth_headers, world.tech, world.pump, "faulty")
    assert changed.status_code == 200
    after = _get(api_client, auth_headers, world.operator, world.pump)
    assert after["source"] == "cache"  # no hizo falta volver a la base
    assert after["operational_status"] == "faulty"
    # Y coincide con lo guardado en PostgreSQL
    assert changed.json()["status_date"] == after["status_date"]
    assert changed.json()["operational_status"] == "faulty"


def test_la_cache_se_sirve_aunque_la_base_cambie_por_fuera_hasta_que_expira(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    _get(api_client, auth_headers, world.operator, world.pump)
    session.execute(
        update(EquipmentSystem)
        .where(EquipmentSystem.id_equipment == world.pump.id_equipment)
        .values(operational_status=OperationalStatus.stopped)
    )
    session.expire_all()
    # Sigue sirviendo el valor en caché...
    assert (
        _get(api_client, auth_headers, world.operator, world.pump)["operational_status"]
        == "operational"
    )
    # ...hasta que la entrada expira o se borra: entonces se reconstruye desde PostgreSQL.
    fake_redis.data.clear()
    rebuilt = _get(api_client, auth_headers, world.operator, world.pump)
    assert rebuilt["source"] == "database"
    assert rebuilt["operational_status"] == "stopped"


def test_si_redis_cae_todo_sigue_funcionando_con_postgres(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    fake_redis.down = True
    read = _get(api_client, auth_headers, world.operator, world.pump)
    assert read["source"] == "database"
    changed = _put(api_client, auth_headers, world.tech, world.pump, "under_maintenance")
    assert changed.status_code == 200
    assert (
        _get(api_client, auth_headers, world.operator, world.pump)["operational_status"]
        == "under_maintenance"
    )
    assert (
        api_client.get(
            f"/lines/{world.line.id_line}/equipment-status", headers=auth_headers(world.operator)
        ).status_code
        == 200
    )
    # Al volver Redis, se reconstruye sola
    fake_redis.down = False
    assert _get(api_client, auth_headers, world.operator, world.pump)["source"] == "database"
    assert _get(api_client, auth_headers, world.operator, world.pump)["source"] == "cache"


def test_estado_de_toda_una_linea_mezcla_cache_y_base(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    _put(api_client, auth_headers, world.tech, world.press, "stopped")  # solo la prensa en caché
    fake_redis.data.pop(f"equipment:status:{world.pump.id_equipment}", None)
    url = f"/lines/{world.line.id_line}/equipment-status"
    rows = api_client.get(url, headers=auth_headers(world.operator)).json()
    assert [r["id_equipment"] for r in rows] == sorted(
        [world.pump.id_equipment, world.press.id_equipment]
    )
    by_id = {r["id_equipment"]: r for r in rows}
    assert by_id[world.press.id_equipment]["source"] == "cache"
    assert by_id[world.press.id_equipment]["operational_status"] == "stopped"
    assert by_id[world.pump.id_equipment]["source"] == "database"
    # La segunda consulta ya sale entera de la caché
    again = api_client.get(url, headers=auth_headers(world.operator)).json()
    assert {r["source"] for r in again} == {"cache"}
    assert (
        api_client.get(
            "/lines/999999/equipment-status", headers=auth_headers(world.operator)
        ).status_code
        == 404
    )
    assert api_client.get(url).status_code == 401


def test_solo_tecnico_y_administrador_cambian_el_estado(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
) -> None:
    for user in (world.operator, world.manager):
        assert _put(api_client, auth_headers, user, world.pump, "faulty").status_code == 403
    assert fake_redis.data == {}  # un intento rechazado no toca la caché
    assert _put(api_client, auth_headers, world.admin, world.pump, "faulty").status_code == 200


def test_borrar_un_equipo_invalida_su_entrada(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    fake_redis: FakeRedis,
    make_user: MakeUser,
) -> None:
    loose = EquipmentSystem(name="Suelto")
    session.add(loose)
    session.flush()
    _get(api_client, auth_headers, world.operator, loose)
    key = f"equipment:status:{loose.id_equipment}"
    assert key in fake_redis.data
    response = api_client.delete(
        f"/equipment/{loose.id_equipment}", headers=auth_headers(world.admin)
    )
    assert response.status_code == 204
    assert key not in fake_redis.data
    # Un equipo con línea no se borra (409) y su entrada se conserva
    _get(api_client, auth_headers, world.operator, world.pump)
    kept = api_client.delete(
        f"/equipment/{world.pump.id_equipment}", headers=auth_headers(world.admin)
    )
    assert kept.status_code == 409
    assert f"equipment:status:{world.pump.id_equipment}" in fake_redis.data


def test_con_un_redis_real_la_entrada_caduca_y_se_comparte(
    real_redis: Redis, session: Session, world: SimpleNamespace
) -> None:
    cache = EquipmentStatusCache(real_redis, ttl_seconds=30)
    cache.store(world.pump)
    entry = cache.get(world.pump.id_equipment)
    assert entry is not None
    assert entry.operational_status is OperationalStatus.operational
    ttl = real_redis.ttl(f"equipment:status:{world.pump.id_equipment}")
    assert 0 < ttl <= 30
    assert cache.get_many([world.pump.id_equipment, 123456]).keys() == {world.pump.id_equipment}
    cache.invalidate(world.pump.id_equipment)
    assert cache.get(world.pump.id_equipment) is None
