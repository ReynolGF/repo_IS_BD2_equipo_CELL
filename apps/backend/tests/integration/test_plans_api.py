from collections import Counter
from collections.abc import Callable
from datetime import date
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.enums import Criticality, Occupation, PlanStatus, TaskType
from app.models.infrastructure import (
    EquipmentLineMembership,
    EquipmentSystem,
    LineAuthorization,
    ProductionLine,
)
from app.models.plans import Plan, PlanOperatorAssignment
from app.models.tasks import Task
from app.models.users import User

pytestmark = pytest.mark.integration

MakeUser = Callable[..., User]
Headers = Callable[[User], dict[str, str]]


def _tech_id(user: User) -> int:
    return user.technician.id_technician  # type: ignore[union-attr]


def _authorize(
    session: Session,
    user: User,
    line: ProductionLine,
    *,
    generate: bool = False,
    validate: bool = False,
) -> None:
    session.add(
        LineAuthorization(
            id_technician=_tech_id(user),
            id_line=line.id_line,
            can_generate=generate,
            can_validate=validate,
        )
    )
    session.flush()


def _make_line_with_tasks(
    session: Session, author: User, name: str, equipment_count: int = 3, per_type: int = 3
) -> SimpleNamespace:
    """Línea con equipos y, en cada uno, ``per_type`` tareas por tipo, creadas por ``author``."""
    line = ProductionLine(name=name, production_process="Proceso")
    session.add(line)
    session.flush()
    levels = [Criticality.low, Criticality.medium, Criticality.high]
    equipment, tasks = [], []
    for e in range(equipment_count):
        item = EquipmentSystem(name=f"{name} equipo {e}")
        session.add(item)
        session.flush()
        session.add(EquipmentLineMembership(id_line=line.id_line, id_equipment=item.id_equipment))
        equipment.append(item)
        for task_type in TaskType:
            for k in range(per_type):
                task = Task(
                    description=f"{name} e{e} {task_type.value} {k}",
                    type=task_type,
                    criticality_level=levels[(e + k) % 3],
                    id_equipment=item.id_equipment,
                    id_creator_technician=_tech_id(author),
                )
                session.add(task)
                tasks.append(task)
    session.flush()
    return SimpleNamespace(line=line, equipment=equipment, tasks=tasks)


@pytest.fixture
def world(session: Session, make_user: MakeUser) -> SimpleNamespace:
    """Línea con 27 tareas de otro técnico, un técnico que genera y otro que valida."""
    author = make_user(Occupation.technician)
    data = _make_line_with_tasks(session, author, "Línea P")
    generator = make_user(Occupation.technician)
    validator = make_user(Occupation.technician)
    _authorize(session, generator, data.line, generate=True)
    _authorize(session, validator, data.line, validate=True)
    return SimpleNamespace(
        line=data.line,
        equipment=data.equipment,
        tasks=data.tasks,
        author=author,
        generator=generator,
        validator=validator,
        manager=make_user(Occupation.plant_manager),
        admin=make_user(Occupation.administrator),
        operator=make_user(Occupation.operator),
    )


def _body(world: SimpleNamespace, **overrides: Any) -> dict[str, Any]:
    body: dict[str, Any] = {
        "id_line": world.line.id_line,
        "criticality_level": "high",
        "preventive_percentage": 50,
        "corrective_percentage": 30,
        "predictive_percentage": 20,
        "system_coverage": 2,
        "total_task_count": 10,
    }
    body.update(overrides)
    return body


def _generate(
    client: TestClient, headers: Headers, world: SimpleNamespace, **overrides: Any
) -> dict[str, Any]:
    response = client.post(
        "/plans/generate", json=_body(world, **overrides), headers=headers(world.generator)
    )
    assert response.status_code == 201, response.text
    return response.json()  # type: ignore[no-any-return]


def _validated_plan(
    client: TestClient, headers: Headers, world: SimpleNamespace, **overrides: Any
) -> dict[str, Any]:
    plan = _generate(client, headers, world, **overrides)
    response = client.post(
        f"/plans/{plan['id_plan']}/validate", json={}, headers=headers(world.validator)
    )
    assert response.status_code == 200, response.text
    return response.json()  # type: ignore[no-any-return]


# ---------------------------------------------------------------------------
# Generación (RF9, RF10, RF11)
# ---------------------------------------------------------------------------


def test_genera_un_plan_con_los_parametros_pedidos(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)

    assert plan["status"] == "generated"
    assert plan["id_line"] == world.line.id_line
    assert plan["id_creator_technician"] == _tech_id(world.generator)
    assert plan["creator_name"] == world.generator.name
    # Parámetros almacenados (RF11)
    assert plan["criticality_level"] == "high"
    assert (
        plan["preventive_percentage"],
        plan["corrective_percentage"],
        plan["predictive_percentage"],
    ) == (50, 30, 20)
    assert plan["system_coverage"] == 2
    assert plan["total_task_count"] == 10
    assert plan["id_origin_revision"] is None
    # El plan cumple lo pedido
    assert len(plan["tasks"]) == 10
    assert len({t["id_task"] for t in plan["tasks"]}) == 10
    assert plan["actual_equipment_count"] == 2
    assert plan["actual_type_counts"] == {"preventive": 5, "corrective": 3, "predictive": 2}


def test_usa_tareas_de_otros_tecnicos_de_la_linea(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    creators = {t["id_creator_technician"] for t in plan["tasks"]}
    assert creators == {_tech_id(world.author)}
    assert _tech_id(world.generator) not in creators  # RF8: creador de tarea ≠ creador de plan


def test_los_porcentajes_se_redondean_y_se_guardan_enteros(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(
        api_client,
        auth_headers,
        world,
        preventive_percentage=33.33,
        corrective_percentage=33.33,
        predictive_percentage=33.34,
        total_task_count=9,
        system_coverage=3,
    )
    assert (
        plan["preventive_percentage"],
        plan["corrective_percentage"],
        plan["predictive_percentage"],
    ) == (33, 33, 33)
    assert plan["actual_type_counts"] == {"preventive": 3, "corrective": 3, "predictive": 3}


@pytest.mark.parametrize("changes", [{"preventive_percentage": 40}, {"predictive_percentage": 25}])
def test_porcentajes_con_suma_fuera_de_99_a_101_dan_422(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    changes: dict[str, Any],
) -> None:
    response = api_client.post(
        "/plans/generate", json=_body(world, **changes), headers=auth_headers(world.generator)
    )
    assert response.status_code == 422


def test_la_estrategia_cambia_las_tareas_elegidas(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    low = _generate(
        api_client,
        auth_headers,
        world,
        criticality_level="low",
        total_task_count=6,
        system_coverage=2,
    )
    assert Counter(t["criticality_level"] for t in low["tasks"])["low"] >= 4
    most = _generate(
        api_client,
        auth_headers,
        world,
        criticality_level="low",
        total_task_count=6,
        system_coverage=2,
        strategy="most_critical",
    )
    assert Counter(t["criticality_level"] for t in most["tasks"])["high"] >= 4


def test_plan_con_tareas_elegidas_solo_usa_esas(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    chosen = [t.id_task for t in world.tasks if t.type is TaskType.preventive][:5]
    plan = _generate(
        api_client,
        auth_headers,
        world,
        task_ids=chosen,
        preventive_percentage=100,
        corrective_percentage=0,
        predictive_percentage=0,
        total_task_count=4,
        system_coverage=2,  # las 5 elegidas están en 2 equipos (3 + 2 tareas)
    )
    assert {t["id_task"] for t in plan["tasks"]} <= set(chosen)
    assert len(plan["tasks"]) == 4


def test_tareas_elegidas_de_otra_linea_dan_422(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    make_user: MakeUser,
) -> None:
    other = _make_line_with_tasks(session, world.author, "Otra línea", equipment_count=1)
    response = api_client.post(
        "/plans/generate",
        json=_body(world, task_ids=[other.tasks[0].id_task, 999999]),
        headers=auth_headers(world.generator),
    )
    assert response.status_code == 422
    assert "no corresponden" in response.json()["detail"]


@pytest.mark.parametrize(
    "changes",
    [
        {"system_coverage": 4},  # la línea solo tiene 3 equipos
        {"total_task_count": 28, "system_coverage": 3},  # solo hay 27 tareas
        {"total_task_count": 12, "system_coverage": 1},  # 1 equipo solo tiene 9 tareas
    ],
)
def test_parametros_imposibles_dan_422_y_no_guardan_nada(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    changes: dict[str, Any],
) -> None:
    response = api_client.post(
        "/plans/generate", json=_body(world, **changes), headers=auth_headers(world.generator)
    )
    assert response.status_code == 422
    assert response.json()["detail"].startswith("No se puede generar el plan")
    assert session.scalar(select(func.count()).select_from(Plan)) == 0


def test_solo_genera_el_tecnico_con_permiso_en_la_linea(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers, make_user: MakeUser
) -> None:
    outsider = make_user(Occupation.technician)
    for user in (world.validator, outsider):  # sin can_generate / sin autorización
        response = api_client.post("/plans/generate", json=_body(world), headers=auth_headers(user))
        assert response.status_code == 403
    for user in (world.manager, world.admin, world.operator):
        response = api_client.post("/plans/generate", json=_body(world), headers=auth_headers(user))
        assert response.status_code == 403
    assert api_client.post("/plans/generate", json=_body(world)).status_code == 401
    missing = api_client.post(
        "/plans/generate", json=_body(world, id_line=999999), headers=auth_headers(world.generator)
    )
    assert missing.status_code == 404


def test_tecnico_desactivado_no_genera(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    headers = auth_headers(world.generator)
    world.generator.is_active = False
    session.flush()
    response = api_client.post("/plans/generate", json=_body(world), headers=headers)
    assert response.status_code == 401


# ---------------------------------------------------------------------------
# Consulta (RF12)
# ---------------------------------------------------------------------------


def test_tecnicos_de_la_linea_ven_los_planes_de_otros(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)

    listing = api_client.get("/plans", headers=auth_headers(world.validator))
    assert listing.status_code == 200
    assert [p["id_plan"] for p in listing.json()["items"]] == [plan["id_plan"]]
    assert listing.json()["items"][0]["line_name"] == "Línea P"
    detail = api_client.get(f"/plans/{plan['id_plan']}", headers=auth_headers(world.validator))
    assert detail.status_code == 200
    assert len(detail.json()["tasks"]) == 10


def test_tecnico_ajeno_a_la_linea_no_ve_sus_planes(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers, make_user: MakeUser
) -> None:
    plan = _generate(api_client, auth_headers, world)
    outsider = make_user(Occupation.technician)

    assert api_client.get("/plans", headers=auth_headers(outsider)).json()["total"] == 0
    by_line = api_client.get(f"/plans?id_line={world.line.id_line}", headers=auth_headers(outsider))
    assert by_line.status_code == 403
    one = api_client.get(f"/plans/{plan['id_plan']}", headers=auth_headers(outsider))
    assert one.status_code == 403


def test_jefe_y_administrador_ven_todo_y_el_operario_no(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    for user in (world.manager, world.admin):
        assert api_client.get("/plans", headers=auth_headers(user)).json()["total"] == 1
        assert (
            api_client.get(f"/plans/{plan['id_plan']}", headers=auth_headers(user)).status_code
            == 200
        )
    assert api_client.get("/plans", headers=auth_headers(world.operator)).status_code == 403
    assert api_client.get("/plans/999999", headers=auth_headers(world.admin)).status_code == 404


def test_filtros_de_la_lista_de_planes(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _generate(api_client, auth_headers, world)
    validated = _validated_plan(api_client, auth_headers, world, total_task_count=6)
    headers = auth_headers(world.manager)

    by_status = api_client.get("/plans?status=validated", headers=headers).json()
    assert [p["id_plan"] for p in by_status["items"]] == [validated["id_plan"]]
    by_creator = api_client.get(
        f"/plans?id_creator_technician={_tech_id(world.generator)}", headers=headers
    ).json()
    assert by_creator["total"] == 2
    paged = api_client.get("/plans?limit=1&offset=0", headers=headers).json()
    assert paged["total"] == 2
    assert len(paged["items"]) == 1
    assert paged["items"][0]["id_plan"] == validated["id_plan"]  # el más reciente primero


# ---------------------------------------------------------------------------
# Validación (RF15)
# ---------------------------------------------------------------------------


def test_tecnico_habilitado_valida_el_plan(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    response = api_client.post(
        f"/plans/{plan['id_plan']}/validate",
        json={"observations": " Todo   correcto "},
        headers=auth_headers(world.validator),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "validated"
    assert len(body["validations"]) == 1
    validation = body["validations"][0]
    assert validation["observations"] == "Todo correcto"
    assert validation["id_technician"] == _tech_id(world.validator)
    assert validation["technician_name"] == world.validator.name


def test_solo_valida_quien_tiene_permiso_de_validacion(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    url = f"/plans/{plan['id_plan']}/validate"
    # El generador solo tiene can_generate; el jefe y el operario no son técnicos.
    for user in (world.generator, world.manager, world.operator):
        assert api_client.post(url, json={}, headers=auth_headers(user)).status_code == 403
    assert (
        api_client.post(
            "/plans/999999/validate", json={}, headers=auth_headers(world.validator)
        ).status_code
        == 404
    )
    still = api_client.get(f"/plans/{plan['id_plan']}", headers=auth_headers(world.admin))
    assert still.json()["status"] == "generated"


def test_un_plan_se_valida_una_sola_vez(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _validated_plan(api_client, auth_headers, world)
    again = api_client.post(
        f"/plans/{plan['id_plan']}/validate", json={}, headers=auth_headers(world.validator)
    )
    assert again.status_code == 409


def test_el_creador_puede_validar_si_tiene_ambos_permisos(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    both = world.generator
    auth = session.get(LineAuthorization, (_tech_id(both), world.line.id_line))
    assert auth is not None
    auth.can_validate = True
    session.flush()
    plan = _generate(api_client, auth_headers, world)
    response = api_client.post(
        f"/plans/{plan['id_plan']}/validate", json={}, headers=auth_headers(both)
    )
    assert response.status_code == 200


# ---------------------------------------------------------------------------
# Revisión (RF13, RF14) y estados (RF16)
# ---------------------------------------------------------------------------


def test_jefe_aprueba_un_plan_validado(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _validated_plan(api_client, auth_headers, world)
    response = api_client.post(
        f"/plans/{plan['id_plan']}/review",
        json={"decision": "approve", "observations": "Aprobado"},
        headers=auth_headers(world.manager),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "approved"
    revision = body["revisions"][0]
    assert revision["decision"] == "approve"
    assert revision["observations"] == "Aprobado"
    assert revision["new_generation_criteria"] is None
    assert revision["manager_name"] == world.manager.name


def test_la_revision_exige_un_plan_validado_y_un_jefe(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    url = f"/plans/{plan['id_plan']}/review"
    approve = {"decision": "approve"}
    # Todavía sin validar
    assert (
        api_client.post(url, json=approve, headers=auth_headers(world.manager)).status_code == 409
    )
    api_client.post(
        f"/plans/{plan['id_plan']}/validate", json={}, headers=auth_headers(world.validator)
    )
    for user in (world.generator, world.validator, world.admin, world.operator):
        assert api_client.post(url, json=approve, headers=auth_headers(user)).status_code == 403
    assert (
        api_client.post(url, json=approve, headers=auth_headers(world.manager)).status_code == 200
    )
    # Ya revisado: no se puede revisar otra vez
    assert (
        api_client.post(url, json=approve, headers=auth_headers(world.manager)).status_code == 409
    )


@pytest.mark.parametrize(
    "body",
    [
        {"decision": "request_new_plan"},  # faltan los criterios
        {"decision": "approve", "new_generation_criteria": "algo"},  # sobran
        {"decision": "otra"},
    ],
)
def test_revision_con_criterios_inconsistentes_da_422(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
    body: dict[str, Any],
) -> None:
    plan = _validated_plan(api_client, auth_headers, world)
    response = api_client.post(
        f"/plans/{plan['id_plan']}/review", json=body, headers=auth_headers(world.manager)
    )
    assert response.status_code == 422


def test_plan_rechazado_se_desasigna_se_conserva_y_queda_inmutable(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _validated_plan(api_client, auth_headers, world)
    session.add(
        PlanOperatorAssignment(
            id_operator=world.operator.operator.id_operator,  # type: ignore[union-attr]
            assignment_date=date(2026, 12, 1),
            id_plan=plan["id_plan"],
        )
    )
    session.flush()

    response = api_client.post(
        f"/plans/{plan['id_plan']}/review",
        json={"decision": "request_new_plan", "new_generation_criteria": "Más preventivas"},
        headers=auth_headers(world.manager),
    )
    assert response.status_code == 200
    body = response.json()
    assert body["status"] == "rejected"
    assert body["revisions"][0]["new_generation_criteria"] == "Más preventivas"

    # Se desasignaron todos los operarios...
    left = session.scalar(
        select(func.count())
        .select_from(PlanOperatorAssignment)
        .where(PlanOperatorAssignment.id_plan == plan["id_plan"])
    )
    assert left == 0
    # ...pero el plan sigue en la base de datos, con sus tareas.
    kept = api_client.get(f"/plans/{plan['id_plan']}", headers=auth_headers(world.admin)).json()
    assert kept["status"] == "rejected"
    assert len(kept["tasks"]) == 10
    # Y no admite más cambios.
    url = f"/plans/{plan['id_plan']}"
    validate = api_client.post(f"{url}/validate", json={}, headers=auth_headers(world.validator))
    review = api_client.post(
        f"{url}/review", json={"decision": "approve"}, headers=auth_headers(world.manager)
    )
    assert validate.status_code == 409
    assert review.status_code == 409


# ---------------------------------------------------------------------------
# Plan nuevo a partir de una revisión (RF14)
# ---------------------------------------------------------------------------


def _rejected_plan(
    client: TestClient, headers: Headers, world: SimpleNamespace
) -> tuple[dict[str, Any], int]:
    plan = _validated_plan(client, headers, world)
    review = client.post(
        f"/plans/{plan['id_plan']}/review",
        json={"decision": "request_new_plan", "new_generation_criteria": "Más críticas"},
        headers=headers(world.manager),
    ).json()
    return review, review["revisions"][0]["id_revision"]


def test_plan_nuevo_queda_asociado_a_la_revision_que_lo_origino(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    rejected, id_revision = _rejected_plan(api_client, auth_headers, world)

    new_plan = _generate(
        api_client, auth_headers, world, id_origin_revision=id_revision, criticality_level="high"
    )
    assert new_plan["id_origin_revision"] == id_revision
    assert new_plan["id_plan"] != rejected["id_plan"]
    assert new_plan["status"] == "generated"
    # El plan rechazado no cambia.
    old = api_client.get(f"/plans/{rejected['id_plan']}", headers=auth_headers(world.admin))
    assert old.json()["status"] == "rejected"


def test_una_revision_origina_un_solo_plan_nuevo(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _, id_revision = _rejected_plan(api_client, auth_headers, world)
    _generate(api_client, auth_headers, world, id_origin_revision=id_revision)
    again = api_client.post(
        "/plans/generate",
        json=_body(world, id_origin_revision=id_revision),
        headers=auth_headers(world.generator),
    )
    assert again.status_code == 409


def test_revision_de_origen_invalida(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    make_user: MakeUser,
) -> None:
    headers = auth_headers(world.generator)
    unknown = api_client.post(
        "/plans/generate", json=_body(world, id_origin_revision=999999), headers=headers
    )
    assert unknown.status_code == 404

    # Una revisión que aprobó no pide plan nuevo.
    plan = _validated_plan(api_client, auth_headers, world)
    approved = api_client.post(
        f"/plans/{plan['id_plan']}/review",
        json={"decision": "approve"},
        headers=auth_headers(world.manager),
    ).json()
    approval_id = approved["revisions"][0]["id_revision"]
    wrong_decision = api_client.post(
        "/plans/generate", json=_body(world, id_origin_revision=approval_id), headers=headers
    )
    assert wrong_decision.status_code == 422

    # Una revisión de otra línea no sirve.
    _, id_revision = _rejected_plan(api_client, auth_headers, world)
    other = _make_line_with_tasks(session, world.author, "Línea Q")
    _authorize(session, world.generator, other.line, generate=True)
    wrong_line = api_client.post(
        "/plans/generate",
        json=_body(world, id_line=other.line.id_line, id_origin_revision=id_revision),
        headers=headers,
    )
    assert wrong_line.status_code == 422


def test_el_plan_rechazado_se_encuentra_con_su_criterio_para_el_tecnico(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    rejected, id_revision = _rejected_plan(api_client, auth_headers, world)
    found = api_client.get("/plans?status=rejected", headers=auth_headers(world.generator)).json()
    assert [p["id_plan"] for p in found["items"]] == [rejected["id_plan"]]
    detail = api_client.get(
        f"/plans/{rejected['id_plan']}", headers=auth_headers(world.generator)
    ).json()
    assert detail["revisions"][0]["id_revision"] == id_revision
    assert detail["revisions"][0]["new_generation_criteria"] == "Más críticas"


def test_el_estado_inicial_de_un_plan_en_la_base_es_generado(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    plan = _generate(api_client, auth_headers, world)
    stored = session.get(Plan, plan["id_plan"])
    assert stored is not None
    assert stored.status is PlanStatus.generated
