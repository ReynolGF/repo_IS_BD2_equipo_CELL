from collections.abc import Callable
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.db.enums import Criticality, Occupation, PlanStatus, TaskType
from app.models.execution import Intervention
from app.models.infrastructure import (
    EquipmentLineMembership,
    EquipmentSystem,
    LineAssignment,
    LineAuthorization,
    ProductionLine,
)
from app.models.plans import Plan, TaskPlanMembership
from app.models.tasks import Task
from app.models.users import User

pytestmark = pytest.mark.integration

MakeUser = Callable[..., User]
Headers = Callable[[User], dict[str, str]]

DAY_1 = "2026-12-01"
DAY_2 = "2026-12-02"


def _tech_id(user: User) -> int:
    return user.technician.id_technician  # type: ignore[union-attr]


def _op_id(user: User) -> int:
    return user.operator.id_operator  # type: ignore[union-attr]


def _make_line(session: Session, author: User, name: str) -> SimpleNamespace:
    """Línea con 2 equipos y 3 tareas por equipo (una de cada tipo)."""
    line = ProductionLine(name=name, production_process="Proceso")
    session.add(line)
    session.flush()
    tasks_by_equipment = []
    for e in range(2):
        equipment = EquipmentSystem(name=f"{name} equipo {e}")
        session.add(equipment)
        session.flush()
        session.add(
            EquipmentLineMembership(id_line=line.id_line, id_equipment=equipment.id_equipment)
        )
        tasks = []
        for task_type in TaskType:
            task = Task(
                description=f"{name} e{e} {task_type.value}",
                type=task_type,
                criticality_level=Criticality.high,
                id_equipment=equipment.id_equipment,
                id_creator_technician=_tech_id(author),
            )
            session.add(task)
            tasks.append(task)
        tasks_by_equipment.append(tasks)
    session.flush()
    return SimpleNamespace(
        line=line, tasks=tasks_by_equipment[0], other_tasks=tasks_by_equipment[1]
    )


def _plan(
    session: Session,
    line: ProductionLine,
    creator: User,
    tasks: list[Task],
    status: PlanStatus = PlanStatus.approved,
) -> Plan:
    plan = Plan(
        status=status,
        criticality_level=Criticality.high,
        preventive_percentage=34,
        corrective_percentage=33,
        predictive_percentage=33,
        system_coverage=1,
        total_task_count=len(tasks),
        id_line=line.id_line,
        id_creator_technician=_tech_id(creator),
    )
    session.add(plan)
    session.flush()
    for task in tasks:
        session.add(TaskPlanMembership(id_plan=plan.id_plan, id_task=task.id_task))
    session.flush()
    return plan


def _authorize(session: Session, user: User, line: ProductionLine, **perm: bool) -> None:
    session.add(
        LineAuthorization(
            id_technician=_tech_id(user),
            id_line=line.id_line,
            can_generate=perm.get("generate", True),
            can_validate=perm.get("validate", True),
        )
    )
    session.flush()


def _works_in(session: Session, user: User, line: ProductionLine) -> None:
    session.add(LineAssignment(id_operator=_op_id(user), id_line=line.id_line))
    session.flush()


@pytest.fixture
def world(session: Session, make_user: MakeUser) -> SimpleNamespace:
    """Línea con un plan aprobado, técnicos, operarios y los demás roles."""
    author = make_user(Occupation.technician)
    data = _make_line(session, author, "Línea E")
    tech_a = make_user(Occupation.technician)
    tech_b = make_user(Occupation.technician)
    _authorize(session, tech_a, data.line)
    # tech_b solo valida: la restricción exige al menos un permiso (generar o validar).
    _authorize(session, tech_b, data.line, generate=False)
    op1 = make_user(Occupation.operator)
    op2 = make_user(Occupation.operator)
    op_off_line = make_user(Occupation.operator)
    _works_in(session, op1, data.line)
    _works_in(session, op2, data.line)
    plan = _plan(session, data.line, tech_a, data.tasks)
    return SimpleNamespace(
        line=data.line,
        tasks=data.tasks,
        other_tasks=data.other_tasks,
        plan=plan,
        author=author,
        tech_a=tech_a,
        tech_b=tech_b,
        outsider=make_user(Occupation.technician),
        op1=op1,
        op2=op2,
        op_off_line=op_off_line,
        manager=make_user(Occupation.plant_manager),
        admin=make_user(Occupation.administrator),
    )


def _assign(
    client: TestClient,
    headers: Headers,
    world: SimpleNamespace,
    operator: User,
    day: str = DAY_1,
    plan: Plan | None = None,
) -> Any:
    return client.post(
        f"/plans/{(plan or world.plan).id_plan}/assignments",
        json={"id_operator": _op_id(operator), "assignment_date": day},
        headers=headers(world.admin),
    )


# ---------------------------------------------------------------------------
# Asignación de planes (RF17)
# ---------------------------------------------------------------------------


def test_administrador_asigna_un_plan_a_un_operario_de_la_linea(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    response = _assign(api_client, auth_headers, world, world.op1)
    assert response.status_code == 201
    body = response.json()
    assert body["id_operator"] == _op_id(world.op1)
    assert body["operator_name"] == world.op1.name
    assert body["assignment_date"] == DAY_1
    assert body["id_plan"] == world.plan.id_plan

    for user in (world.admin, world.manager):
        listing = api_client.get(
            f"/plans/{world.plan.id_plan}/assignments", headers=auth_headers(user)
        )
        assert listing.status_code == 200
        assert [a["id_operator"] for a in listing.json()] == [_op_id(world.op1)]


def test_un_plan_se_asigna_a_varios_operarios_y_fechas(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    assert _assign(api_client, auth_headers, world, world.op1, DAY_1).status_code == 201
    assert _assign(api_client, auth_headers, world, world.op2, DAY_1).status_code == 201
    assert _assign(api_client, auth_headers, world, world.op1, DAY_2).status_code == 201
    listing = api_client.get(
        f"/plans/{world.plan.id_plan}/assignments", headers=auth_headers(world.admin)
    )
    assert len(listing.json()) == 3


def test_solo_el_administrador_asigna(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    body = {"id_operator": _op_id(world.op1), "assignment_date": DAY_1}
    url = f"/plans/{world.plan.id_plan}/assignments"
    for user in (world.manager, world.tech_a, world.op1):
        assert api_client.post(url, json=body, headers=auth_headers(user)).status_code == 403
    assert api_client.post(url, json=body).status_code == 401
    for user in (world.tech_a, world.op1):
        assert api_client.get(url, headers=auth_headers(user)).status_code == 403


def test_el_tecnico_ve_si_el_plan_esta_asignado_sin_listar_asignaciones(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    detail_url = f"/plans/{world.plan.id_plan}"
    before = api_client.get(detail_url, headers=auth_headers(world.tech_a))
    assert before.status_code == 200
    assert before.json()["is_assigned"] is False

    assert _assign(api_client, auth_headers, world, world.op1).status_code == 201

    after = api_client.get(detail_url, headers=auth_headers(world.tech_a))
    assert after.status_code == 200
    assert after.json()["is_assigned"] is True
    listing = api_client.get("/plans", headers=auth_headers(world.tech_a))
    assert listing.status_code == 200
    assert [plan["is_assigned"] for plan in listing.json()["items"]] == [True]
    # El listado nominal de asignaciones sigue restringido a administrador y jefe.
    assert (
        api_client.get(f"{detail_url}/assignments", headers=auth_headers(world.tech_a)).status_code
        == 403
    )


def test_un_operario_no_recibe_dos_planes_el_mismo_dia(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    second = _plan(session, world.line, world.tech_a, world.other_tasks)
    assert _assign(api_client, auth_headers, world, world.op1, DAY_1).status_code == 201

    conflict = _assign(api_client, auth_headers, world, world.op1, DAY_1, plan=second)
    assert conflict.status_code == 409
    assert str(world.plan.id_plan) in conflict.json()["detail"]
    # Otro día, o con otro operario, sí se puede.
    assert (
        _assign(api_client, auth_headers, world, world.op1, DAY_2, plan=second).status_code == 201
    )
    assert (
        _assign(api_client, auth_headers, world, world.op2, DAY_1, plan=second).status_code == 201
    )
    # Repetir exactamente la misma asignación no es un conflicto.
    assert _assign(api_client, auth_headers, world, world.op1, DAY_1).status_code == 201


def test_asignacion_invalida(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    make_user: MakeUser,
) -> None:
    # Operario que no trabaja en la línea del plan
    off_line = _assign(api_client, auth_headers, world, world.op_off_line)
    assert off_line.status_code == 422
    # Operario con la cuenta desactivada
    inactive = make_user(Occupation.operator, is_active=False)
    _works_in(session, inactive, world.line)
    assert _assign(api_client, auth_headers, world, inactive).status_code == 422
    # Operario y plan inexistentes
    url = f"/plans/{world.plan.id_plan}/assignments"
    ghost = api_client.post(
        url,
        json={"id_operator": 999999, "assignment_date": DAY_1},
        headers=auth_headers(world.admin),
    )
    assert ghost.status_code == 404
    no_plan = api_client.post(
        "/plans/999999/assignments",
        json={"id_operator": _op_id(world.op1), "assignment_date": DAY_1},
        headers=auth_headers(world.admin),
    )
    assert no_plan.status_code == 404
    # Fecha mal formada
    bad_date = api_client.post(
        url,
        json={"id_operator": _op_id(world.op1), "assignment_date": "mañana"},
        headers=auth_headers(world.admin),
    )
    assert bad_date.status_code == 422


@pytest.mark.parametrize(
    ("status", "expected"),
    [
        (PlanStatus.generated, 409),
        (PlanStatus.validated, 409),
        (PlanStatus.rejected, 409),
        (PlanStatus.completed, 409),
        (PlanStatus.approved, 201),
        (PlanStatus.in_execution, 201),
    ],
)
def test_solo_se_asignan_planes_aprobados_o_en_ejecucion(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    status: PlanStatus,
    expected: int,
) -> None:
    plan = _plan(session, world.line, world.tech_a, world.other_tasks, status=status)
    assert _assign(api_client, auth_headers, world, world.op1, plan=plan).status_code == expected


def test_quitar_una_asignacion(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    url = f"/plans/{world.plan.id_plan}/assignments/{_op_id(world.op1)}/{DAY_1}"
    assert api_client.delete(url, headers=auth_headers(world.manager)).status_code == 403
    assert api_client.delete(url, headers=auth_headers(world.admin)).status_code == 204
    assert api_client.delete(url, headers=auth_headers(world.admin)).status_code == 404
    other_plan = _plan(session, world.line, world.tech_a, world.other_tasks)
    _assign(api_client, auth_headers, world, world.op1, plan=other_plan)
    wrong_plan = f"/plans/{world.plan.id_plan}/assignments/{_op_id(world.op1)}/{DAY_1}"
    assert api_client.delete(wrong_plan, headers=auth_headers(world.admin)).status_code == 404


@pytest.mark.parametrize("status", [PlanStatus.completed, PlanStatus.rejected])
def test_no_se_quitan_asignaciones_de_planes_finalizados(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
    status: PlanStatus,
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    world.plan.status = status
    session.flush()
    url = f"/plans/{world.plan.id_plan}/assignments/{_op_id(world.op1)}/{DAY_1}"
    assert api_client.delete(url, headers=auth_headers(world.admin)).status_code == 409


# ---------------------------------------------------------------------------
# Planes del operario (RF18)
# ---------------------------------------------------------------------------


def test_el_operario_ve_sus_planes_organizados_por_linea(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    other = _make_line(session, world.author, "Línea A (otra)")
    _works_in(session, world.op1, other.line)
    _authorize(session, world.tech_a, other.line)  # el creador del plan debe estar autorizado
    other_plan = _plan(session, other.line, world.tech_a, other.tasks)
    _assign(api_client, auth_headers, world, world.op1, DAY_2)
    _assign(api_client, auth_headers, world, world.op1, DAY_1, plan=other_plan)

    response = api_client.get("/operators/me/plans", headers=auth_headers(world.op1))
    assert response.status_code == 200
    groups = response.json()
    # Orden alfabético de líneas: "Línea A (otra)" antes que "Línea E".
    assert [g["line"]["name"] for g in groups] == ["Línea A (otra)", "Línea E"]
    assert [p["plan"]["id_plan"] for p in groups[0]["plans"]] == [other_plan.id_plan]
    assert groups[1]["plans"][0]["assignment_date"] == DAY_2
    assert groups[1]["plans"][0]["plan"]["id_plan"] == world.plan.id_plan
    assert groups[1]["plans"][0]["plan"]["status"] == "approved"

    recent = api_client.get(
        f"/operators/me/plans?from_date={DAY_2}", headers=auth_headers(world.op1)
    ).json()
    assert [g["line"]["name"] for g in recent] == ["Línea E"]


def test_el_operario_solo_ve_los_suyos_y_los_demas_roles_no_usan_esa_ruta(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    assert api_client.get("/operators/me/plans", headers=auth_headers(world.op2)).json() == []
    for user in (world.tech_a, world.manager, world.admin):
        assert api_client.get("/operators/me/plans", headers=auth_headers(user)).status_code == 403


def test_el_operario_abre_el_detalle_solo_de_sus_planes(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    url = f"/plans/{world.plan.id_plan}"
    mine = api_client.get(url, headers=auth_headers(world.op1))
    assert mine.status_code == 200
    assert len(mine.json()["tasks"]) == 3
    assert api_client.get(url, headers=auth_headers(world.op2)).status_code == 403
    # La lista general de planes no es para operarios.
    assert api_client.get("/plans", headers=auth_headers(world.op1)).status_code == 403


# ---------------------------------------------------------------------------
# Intervenciones (RF19, RF20) y cierre
# ---------------------------------------------------------------------------


def _intervene(
    client: TestClient,
    headers: Headers,
    world: SimpleNamespace,
    operator: User,
    task: Task | None = None,
    result: str = "fulfilled",
    **extra: Any,
) -> Any:
    return client.post(
        f"/plans/{world.plan.id_plan}/interventions",
        json={"id_task": (task or world.tasks[0]).id_task, "result": result, **extra},
        headers=headers(operator),
    )


def test_operario_registra_una_intervencion_y_el_plan_pasa_a_en_ejecucion(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    response = _intervene(
        api_client, auth_headers, world, world.op1, observations="  Cambiado   el filtro "
    )
    assert response.status_code == 201
    body = response.json()
    assert body["id_plan"] == world.plan.id_plan
    assert body["id_task"] == world.tasks[0].id_task
    assert body["id_operator"] == _op_id(world.op1)
    assert body["operator_name"] == world.op1.name
    assert body["result"] == "fulfilled"
    assert body["observations"] == "Cambiado el filtro"
    assert body["occurred_at"]  # fecha y hora puestas por el servidor
    assert body["task_description"] == world.tasks[0].description

    plan = api_client.get(f"/plans/{world.plan.id_plan}", headers=auth_headers(world.admin))
    assert plan.json()["status"] == "in_execution"


def test_una_tarea_admite_varias_intervenciones_con_distinto_resultado(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    for result in ("partial", "fulfilled", "unfulfilled"):
        assert (
            _intervene(api_client, auth_headers, world, world.op1, result=result).status_code == 201
        )
    listing = api_client.get(
        f"/plans/{world.plan.id_plan}/interventions", headers=auth_headers(world.op1)
    ).json()
    assert [i["result"] for i in listing] == ["partial", "fulfilled", "unfulfilled"]


def test_intervencion_invalida(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    # Tarea de otro equipo que no está en el plan
    foreign = _intervene(api_client, auth_headers, world, world.op1, task=world.other_tasks[0])
    assert foreign.status_code == 422
    assert foreign.json()["detail"] == "La tarea no pertenece a este plan"
    # Resultado desconocido
    assert _intervene(api_client, auth_headers, world, world.op1, result="roto").status_code == 422
    # Plan inexistente
    missing = api_client.post(
        "/plans/999999/interventions",
        json={"id_task": world.tasks[0].id_task, "result": "fulfilled"},
        headers=auth_headers(world.op1),
    )
    assert missing.status_code == 404
    # Nada de lo anterior dejó registros ni movió el plan.
    plan = api_client.get(f"/plans/{world.plan.id_plan}", headers=auth_headers(world.admin))
    assert plan.json()["status"] == "approved"


def test_solo_registra_el_operario_que_tiene_el_plan_asignado(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    for user in (world.op2, world.op_off_line):  # operarios sin ese plan
        assert _intervene(api_client, auth_headers, world, user).status_code == 403
    for user in (world.tech_a, world.manager, world.admin):  # no son operarios
        assert _intervene(api_client, auth_headers, world, user).status_code == 403
    assert (
        api_client.post(
            f"/plans/{world.plan.id_plan}/interventions",
            json={"id_task": world.tasks[0].id_task, "result": "fulfilled"},
        ).status_code
        == 401
    )


def test_no_se_registran_intervenciones_en_un_plan_finalizado(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    world.plan.status = PlanStatus.completed
    session.flush()
    assert _intervene(api_client, auth_headers, world, world.op1).status_code == 409


def test_sin_intervenciones_no_hay_incumplimiento_implicito(
    api_client: TestClient, session: Session, world: SimpleNamespace, auth_headers: Headers
) -> None:
    """RF20: la ausencia de un registro no se interpreta como incumplimiento."""
    _assign(api_client, auth_headers, world, world.op1)
    listing = api_client.get(
        f"/plans/{world.plan.id_plan}/interventions", headers=auth_headers(world.admin)
    )
    assert listing.json() == []
    assert session.scalar(select(func.count()).select_from(Intervention)) == 0
    # El plan no se completa solo ni se puede cerrar sin haber empezado.
    done = api_client.post(
        f"/plans/{world.plan.id_plan}/complete", headers=auth_headers(world.admin)
    )
    assert done.status_code == 409
    assert session.scalar(select(func.count()).select_from(Intervention)) == 0


def test_quien_ve_las_intervenciones(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    _assign(api_client, auth_headers, world, world.op2)
    _intervene(api_client, auth_headers, world, world.op1, task=world.tasks[0])
    _intervene(api_client, auth_headers, world, world.op2, task=world.tasks[1])
    url = f"/plans/{world.plan.id_plan}/interventions"

    # Cada operario ve solo las suyas
    own = api_client.get(url, headers=auth_headers(world.op1)).json()
    assert [i["id_operator"] for i in own] == [_op_id(world.op1)]
    # Técnico de la línea, jefe y administrador ven todas
    for user in (world.tech_a, world.tech_b, world.manager, world.admin):
        assert len(api_client.get(url, headers=auth_headers(user)).json()) == 2
    only_task = api_client.get(
        f"{url}?id_task={world.tasks[1].id_task}", headers=auth_headers(world.admin)
    ).json()
    assert [i["id_task"] for i in only_task] == [world.tasks[1].id_task]
    # Técnico ajeno a la línea y operario sin el plan no ven nada
    assert api_client.get(url, headers=auth_headers(world.outsider)).status_code == 403
    assert api_client.get(url, headers=auth_headers(world.op_off_line)).status_code == 403
    assert (
        api_client.get("/plans/999999/interventions", headers=auth_headers(world.admin)).status_code
        == 404
    )


def test_cierre_del_plan(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    url = f"/plans/{world.plan.id_plan}/complete"
    # Todavía aprobado, sin empezar
    assert api_client.post(url, headers=auth_headers(world.op1)).status_code == 409
    _intervene(api_client, auth_headers, world, world.op1)

    # Técnicos y operarios sin el plan no pueden cerrarlo
    for user in (world.tech_a, world.op2):
        assert api_client.post(url, headers=auth_headers(user)).status_code == 403
    done = api_client.post(url, headers=auth_headers(world.op1))
    assert done.status_code == 200
    assert done.json()["status"] == "completed"
    # Es un estado final
    assert api_client.post(url, headers=auth_headers(world.admin)).status_code == 409
    assert (
        api_client.post("/plans/999999/complete", headers=auth_headers(world.admin)).status_code
        == 404
    )


@pytest.mark.parametrize("closer", ["manager", "admin"])
def test_jefe_y_administrador_tambien_cierran(
    api_client: TestClient, world: SimpleNamespace, auth_headers: Headers, closer: str
) -> None:
    _assign(api_client, auth_headers, world, world.op1)
    _intervene(api_client, auth_headers, world, world.op1)
    response = api_client.post(
        f"/plans/{world.plan.id_plan}/complete", headers=auth_headers(getattr(world, closer))
    )
    assert response.status_code == 200
    assert response.json()["status"] == "completed"


def test_baja_de_un_operario_lo_desasigna_de_planes_no_finalizados(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    """Integra la decisión de la Fase 2 con la asignación de la Fase 5."""
    finished = _plan(session, world.line, world.tech_a, world.other_tasks)
    _assign(api_client, auth_headers, world, world.op1, DAY_1)
    _assign(api_client, auth_headers, world, world.op1, DAY_2, plan=finished)
    finished.status = PlanStatus.completed
    session.flush()

    off = api_client.patch(
        f"/users/{world.op1.id_user}", json={"is_active": False}, headers=auth_headers(world.admin)
    )
    assert off.status_code == 200
    plan_assignments = api_client.get(
        f"/plans/{world.plan.id_plan}/assignments", headers=auth_headers(world.admin)
    )
    assert plan_assignments.json() == []
    kept = api_client.get(
        f"/plans/{finished.id_plan}/assignments", headers=auth_headers(world.admin)
    )
    assert len(kept.json()) == 1  # el plan completado conserva su historial
