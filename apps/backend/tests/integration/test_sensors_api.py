from collections.abc import Callable
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from pymongo.database import Database
from sqlalchemy.orm import Session

from app.db.enums import Occupation
from app.models.infrastructure import EquipmentLineMembership, EquipmentSystem, ProductionLine
from app.models.users import User

pytestmark = pytest.mark.integration

MakeUser = Callable[..., User]
Headers = Callable[[User], dict[str, str]]


def _equipment(session: Session, name: str) -> EquipmentSystem:
    equipment = EquipmentSystem(name=name)
    session.add(equipment)
    session.flush()
    return equipment


def _reading(sensor: str, moment: str, value: Any) -> dict[str, Any]:
    return {"sensor_type": sensor, "measured_at": moment, "value": value}


@pytest.fixture
def world(session: Session, make_user: MakeUser) -> SimpleNamespace:
    """Una línea con dos equipos, un tercer equipo suelto y un usuario de cada rol."""
    line = ProductionLine(name="Línea S", production_process="Prensado")
    session.add(line)
    session.flush()
    pump = _equipment(session, "Bomba")
    press = _equipment(session, "Prensa")
    loose = _equipment(session, "Equipo suelto")
    for equipment in (pump, press):
        session.add(
            EquipmentLineMembership(id_line=line.id_line, id_equipment=equipment.id_equipment)
        )
    session.flush()
    return SimpleNamespace(
        line=line,
        pump=pump,
        press=press,
        loose=loose,
        tech=make_user(Occupation.technician),
        manager=make_user(Occupation.plant_manager),
        admin=make_user(Occupation.administrator),
        operator=make_user(Occupation.operator),
    )


def _post(
    client: TestClient,
    headers: Headers,
    user: User,
    equipment: EquipmentSystem,
    readings: list[dict[str, Any]],
) -> Any:
    return client.post(
        f"/equipment/{equipment.id_equipment}/readings",
        json={"readings": readings},
        headers=headers(user),
    )


# ---------------------------------------------------------------------------
# Ingesta (RF38)
# ---------------------------------------------------------------------------


def test_ingesta_y_lectura_de_lecturas(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    response = _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [
            _reading("temperature", "2026-11-01T10:00:00Z", 70.5),
            _reading("vibration", "2026-11-01T10:00:00Z", 3.2),
            _reading("pressure", "2026-11-01T11:00:00+00:00", 450),
        ],
    )
    assert response.status_code == 201
    assert response.json() == {"accepted": 3, "duplicates": 0, "rejected": 0}

    listing = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings", headers=auth_headers(world.manager)
    ).json()
    assert listing["total"] == 3
    first = listing["items"][0]  # la más reciente primero
    assert first["sensor_type"] == "pressure"
    assert first["value"] == 450
    assert first["id_equipment"] == world.pump.id_equipment
    assert first["measured_at"].startswith("2026-11-01T11:00:00")

    only = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings?sensor_type=vibration",
        headers=auth_headers(world.admin),
    ).json()
    assert [r["value"] for r in only["items"]] == [3.2]


def test_las_lecturas_repetidas_se_ignoran(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    reading = _reading("temperature", "2026-11-01T10:00:00Z", 70)
    assert _post(mongo_api, auth_headers, world.tech, world.pump, [reading]).json()["accepted"] == 1
    again = _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [{**reading, "value": 99}, _reading("temperature", "2026-11-01T10:01:00Z", 71)],
    )
    assert again.json() == {"accepted": 1, "duplicates": 1, "rejected": 0}
    # Mismo instante dentro del mismo lote
    twice = _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [
            _reading("pressure", "2026-11-02T00:00:00Z", 1),
            _reading("pressure", "2026-11-02T00:00:00Z", 2),
        ],
    )
    assert twice.json() == {"accepted": 1, "duplicates": 1, "rejected": 0}
    # El histórico es de solo adición: el valor original no se sobrescribió
    stored = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings?sensor_type=temperature",
        headers=auth_headers(world.tech),
    ).json()
    assert sorted(r["value"] for r in stored["items"]) == [70, 71]


def test_los_microsegundos_se_recortan_a_milisegundos(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [_reading("temperature", "2026-11-01T10:00:00.123456Z", 1)],
    )
    again = _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [_reading("temperature", "2026-11-01T10:00:00.123999Z", 2)],
    )
    assert again.json()["duplicates"] == 1


def test_lecturas_incorrectas_se_separan_para_revision(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    response = _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [
            _reading("temperature", "2026-11-01T10:00:00Z", 70),
            _reading("humidity", "2026-11-01T10:00:00Z", 50),
            _reading("temperature", "2026-11-01T10:05:00Z", "caliente"),
            _reading("pressure", "2026-11-01T10:05:00Z", -5),
            _reading("vibration", "2099-01-01T00:00:00Z", 1),
            _reading("vibration", "2026-11-01T10:05:00", 1),
            _reading("vibration", "ayer", 1),
        ],
    )
    assert response.status_code == 201
    assert response.json() == {"accepted": 1, "duplicates": 0, "rejected": 6}

    stored = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings", headers=auth_headers(world.tech)
    ).json()
    assert stored["total"] == 1  # lo incorrecto no entra al histórico

    rejected = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings/rejected", headers=auth_headers(world.tech)
    ).json()
    assert rejected["total"] == 6
    reasons = " | ".join(item["reason"] for item in rejected["items"])
    for fragment in ("Tipo de sensor", "número", "rango", "futuro", "zona horaria", "formato"):
        assert fragment in reasons
    assert all(item["raw"] for item in rejected["items"])
    # La revisión de rechazos es de técnico o administrador, no del jefe
    denied = mongo_api.get(
        f"/equipment/{world.pump.id_equipment}/readings/rejected",
        headers=auth_headers(world.manager),
    )
    assert denied.status_code == 403


def test_ingesta_permisos_y_errores(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    ok = [_reading("temperature", "2026-11-01T10:00:00Z", 70)]
    for user in (world.manager, world.operator):
        assert _post(mongo_api, auth_headers, user, world.pump, ok).status_code == 403
    assert _post(mongo_api, auth_headers, world.admin, world.pump, ok).status_code == 201
    url = f"/equipment/{world.pump.id_equipment}/readings"
    assert mongo_api.post(url, json={"readings": ok}).status_code == 401
    # Equipo inexistente: la referencia lógica se comprueba en PostgreSQL
    missing = mongo_api.post(
        "/equipment/999999/readings", json={"readings": ok}, headers=auth_headers(world.tech)
    )
    assert missing.status_code == 404
    # Lote vacío o demasiado grande
    assert (
        mongo_api.post(url, json={"readings": []}, headers=auth_headers(world.tech)).status_code
        == 422
    )
    big = {"readings": [ok[0]] * 1001}
    assert mongo_api.post(url, json=big, headers=auth_headers(world.tech)).status_code == 422
    assert mongo_api.post(url, json={}, headers=auth_headers(world.tech)).status_code == 422


def test_las_lecturas_se_guardan_en_una_coleccion_de_series_temporales(
    mongo_api: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    mongo_database: Database[dict[str, Any]],
) -> None:
    _post(
        mongo_api,
        auth_headers,
        world.tech,
        world.pump,
        [_reading("temperature", "2026-11-01T10:00:00Z", 70)],
    )
    (info,) = mongo_database.list_collections(filter={"name": "sensor_readings"})
    assert info["type"] == "timeseries"
    assert info["options"]["timeseries"]["timeField"] == "measured_at"
    assert info["options"]["timeseries"]["metaField"] == "meta"
    document = mongo_database["sensor_readings"].find_one({}, {"_id": 0})
    assert document is not None
    assert document["meta"] == {
        "id_equipment": world.pump.id_equipment,
        "sensor_type": "temperature",
    }
    assert document["value"] == 70
    index = mongo_database["sensor_readings"].index_information()[
        "ix_reading_equipment_sensor_moment"
    ]
    assert index["key"] == [("meta.id_equipment", 1), ("meta.sensor_type", 1), ("measured_at", 1)]
    assert not index.get("unique")  # las series temporales no admiten índices únicos


def test_si_existe_una_coleccion_normal_se_pide_migrarla(
    mongo_api: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    mongo_database: Database[dict[str, Any]],
) -> None:
    mongo_database.create_collection("sensor_readings")  # forma de la versión anterior
    with pytest.raises(RuntimeError, match="migrate_sensor_readings"):
        _post(
            mongo_api,
            auth_headers,
            world.tech,
            world.pump,
            [_reading("temperature", "2026-11-01T10:00:00Z", 70)],
        )


def test_la_migracion_convierte_la_coleccion_normal_en_serie_temporal(
    mongo_database: Database[dict[str, Any]],
) -> None:
    from datetime import UTC, datetime

    from app.scripts.migrate_sensor_readings import migrate

    moment = datetime(2026, 11, 1, 10, 0, tzinfo=UTC)
    mongo_database["sensor_readings"].insert_many(
        [
            {"id_equipment": 1, "sensor_type": "temperature", "measured_at": moment, "value": 70.0},
            {"id_equipment": 2, "sensor_type": "pressure", "measured_at": moment, "value": 5.0},
        ]
    )
    assert migrate(mongo_database) == 2
    (info,) = mongo_database.list_collections(filter={"name": "sensor_readings"})
    assert info["type"] == "timeseries"
    migrated = mongo_database["sensor_readings"].find_one({"meta.id_equipment": 2}, {"_id": 0})
    assert migrated is not None
    assert migrated["meta"]["sensor_type"] == "pressure"
    assert mongo_database["sensor_readings_old"].count_documents({}) == 2  # se conserva
    assert migrate(mongo_database) == 0  # idempotente


def test_paginacion_de_lecturas(
    mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    readings = [_reading("temperature", f"2026-11-01T10:{m:02d}:00Z", m) for m in range(10)]
    _post(mongo_api, auth_headers, world.tech, world.pump, readings)
    url = f"/equipment/{world.pump.id_equipment}/readings"
    page = mongo_api.get(f"{url}?limit=4&offset=4", headers=auth_headers(world.tech)).json()
    assert page["total"] == 10
    assert [r["value"] for r in page["items"]] == [5, 4, 3, 2]
    assert mongo_api.get(f"{url}?limit=0", headers=auth_headers(world.tech)).status_code == 422


# ---------------------------------------------------------------------------
# Consultas agregadas (RF40)
# ---------------------------------------------------------------------------


@pytest.fixture
def loaded(mongo_api: TestClient, world: SimpleNamespace, auth_headers: Headers) -> SimpleNamespace:
    """Carga lecturas en la bomba, la prensa y el equipo suelto."""
    pump = [
        _reading("temperature", "2026-11-01T10:00:00Z", 60),
        _reading("temperature", "2026-11-01T10:30:00Z", 80),
        _reading("temperature", "2026-11-01T11:00:00Z", 100),
        _reading("temperature", "2026-11-02T09:00:00Z", 40),
        _reading("vibration", "2026-11-01T10:00:00Z", 2),
        _reading("vibration", "2026-11-01T10:10:00Z", 4),
    ]
    press = [
        _reading("temperature", "2026-11-01T10:00:00Z", 200),
        _reading("pressure", "2026-11-03T00:00:00Z", 900),
    ]
    loose = [_reading("temperature", "2026-11-01T10:00:00Z", 999)]
    for equipment, readings in ((world.pump, pump), (world.press, press), (world.loose, loose)):
        assert _post(mongo_api, auth_headers, world.tech, equipment, readings).status_code == 201
    return world


def _stats(client: TestClient, headers: Headers, user: User, path: str, **params: Any) -> Any:
    return client.get(path, params=params, headers=headers(user))


def test_estadisticas_de_un_equipo_por_sensor(
    mongo_api: TestClient, loaded: SimpleNamespace, auth_headers: Headers
) -> None:
    path = f"/equipment/{loaded.pump.id_equipment}/readings/stats"
    response = _stats(mongo_api, auth_headers, loaded.manager, path)
    assert response.status_code == 200
    rows = {row["sensor_type"]: row for row in response.json()}
    assert rows["temperature"]["count"] == 4
    assert rows["temperature"]["min"] == 40
    assert rows["temperature"]["max"] == 100
    assert rows["temperature"]["avg"] == pytest.approx(70)
    assert rows["temperature"]["period_start"] is None
    assert rows["vibration"]["count"] == 2
    assert rows["vibration"]["avg"] == pytest.approx(3)
    assert "pressure" not in rows  # sin lecturas no hay fila


def test_estadisticas_filtran_por_sensor_y_periodo(
    mongo_api: TestClient, loaded: SimpleNamespace, auth_headers: Headers
) -> None:
    path = f"/equipment/{loaded.pump.id_equipment}/readings/stats"
    rows = _stats(
        mongo_api,
        auth_headers,
        loaded.tech,
        path,
        sensor_type="temperature",
        date_from="2026-11-01T10:30:00Z",
        date_to="2026-11-01T11:00:00Z",
    ).json()
    assert len(rows) == 1  # los extremos están incluidos
    assert rows[0]["count"] == 2
    assert rows[0]["min"] == 80
    assert rows[0]["max"] == 100
    only_from = _stats(
        mongo_api,
        auth_headers,
        loaded.tech,
        path,
        sensor_type="temperature",
        date_from="2026-11-02T00:00:00Z",
    ).json()
    assert only_from[0]["count"] == 1


def test_estadisticas_por_hora_y_por_dia(
    mongo_api: TestClient, loaded: SimpleNamespace, auth_headers: Headers
) -> None:
    path = f"/equipment/{loaded.pump.id_equipment}/readings/stats"
    hourly = _stats(
        mongo_api, auth_headers, loaded.tech, path, sensor_type="temperature", granularity="hour"
    ).json()
    assert [(r["period_start"][:13], r["count"]) for r in hourly] == [
        ("2026-11-01T10", 2),
        ("2026-11-01T11", 1),
        ("2026-11-02T09", 1),
    ]
    assert hourly[0]["avg"] == pytest.approx(70)

    daily = _stats(
        mongo_api, auth_headers, loaded.tech, path, sensor_type="temperature", granularity="day"
    ).json()
    assert [(r["period_start"][:10], r["count"]) for r in daily] == [
        ("2026-11-01", 3),
        ("2026-11-02", 1),
    ]
    assert daily[0]["max"] == 100


def test_estadisticas_de_una_linea_agrupan_por_equipo_y_excluyen_otros(
    mongo_api: TestClient, loaded: SimpleNamespace, auth_headers: Headers
) -> None:
    path = f"/lines/{loaded.line.id_line}/readings/stats"
    rows = _stats(mongo_api, auth_headers, loaded.manager, path).json()
    summary = {(r["id_equipment"], r["sensor_type"]): r["count"] for r in rows}
    assert summary == {
        (loaded.pump.id_equipment, "temperature"): 4,
        (loaded.pump.id_equipment, "vibration"): 2,
        (loaded.press.id_equipment, "temperature"): 1,
        (loaded.press.id_equipment, "pressure"): 1,
    }  # el equipo suelto no pertenece a la línea
    filtered = _stats(
        mongo_api,
        auth_headers,
        loaded.admin,
        path,
        sensor_type="temperature",
        date_to="2026-11-01T23:59:59Z",
    ).json()
    assert sum(r["count"] for r in filtered) == 3 + 1


def test_estadisticas_de_linea_vacia_o_inexistente(
    mongo_api: TestClient, loaded: SimpleNamespace, session: Session, auth_headers: Headers
) -> None:
    empty = ProductionLine(name="Línea vacía", production_process="Nada")
    session.add(empty)
    session.flush()
    assert (
        _stats(
            mongo_api, auth_headers, loaded.tech, f"/lines/{empty.id_line}/readings/stats"
        ).json()
        == []
    )
    assert (
        _stats(mongo_api, auth_headers, loaded.tech, "/lines/999999/readings/stats").status_code
        == 404
    )


def test_estadisticas_validaciones_y_permisos(
    mongo_api: TestClient, loaded: SimpleNamespace, auth_headers: Headers
) -> None:
    path = f"/equipment/{loaded.pump.id_equipment}/readings/stats"
    inverted = _stats(
        mongo_api,
        auth_headers,
        loaded.tech,
        path,
        date_from="2026-11-05T00:00:00Z",
        date_to="2026-11-01T00:00:00Z",
    )
    assert inverted.status_code == 422
    naive = _stats(mongo_api, auth_headers, loaded.tech, path, date_from="2026-11-05T00:00:00")
    assert naive.status_code == 422
    assert (
        _stats(mongo_api, auth_headers, loaded.tech, path, sensor_type="humidity").status_code
        == 422
    )
    assert _stats(mongo_api, auth_headers, loaded.tech, path, granularity="week").status_code == 422
    assert (
        _stats(mongo_api, auth_headers, loaded.tech, "/equipment/999999/readings/stats").status_code
        == 404
    )
    # Los operarios consultan el estado, no el análisis de sensores
    assert _stats(mongo_api, auth_headers, loaded.operator, path).status_code == 403
    assert mongo_api.get(path).status_code == 401
