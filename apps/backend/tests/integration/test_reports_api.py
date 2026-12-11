from collections.abc import Callable
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.db.enums import Criticality, InterventionResult, PlanStatus
from app.models.execution import Intervention, Reinspection
from app.models.plans import Plan, Validation
from app.models.users import User
from tests.integration.test_execution_api import (
    _authorize,
    _make_line,
    _op_id,
    _plan,
    _tech_id,
    _works_in,
    world,  # noqa: F401
)

pytestmark = pytest.mark.integration

Headers = Callable[[User], dict[str, str]]
R = InterventionResult


def _do(
    session: Session,
    w: SimpleNamespace,
    operator: User,
    task_index: int,
    result: InterventionResult,
) -> None:
    session.add(
        Intervention(
            id_plan=w.plan.id_plan,
            id_task=w.tasks[task_index].id_task,
            id_operator=_op_id(operator),
            result=result,
        )
    )
    session.flush()


@pytest.fixture
def data(session: Session, world: SimpleNamespace) -> SimpleNamespace:
    """Intervenciones: tarea 0 (baja) cumplida por ambos; tareas 1 y 2 (alta) con fallos."""
    world.tasks[0].criticality_level = Criticality.low
    session.flush()
    _do(session, world, world.op1, 0, R.fulfilled)
    _do(session, world, world.op2, 0, R.fulfilled)
    _do(session, world, world.op1, 1, R.partial)
    _do(session, world, world.op2, 1, R.fulfilled)
    _do(session, world, world.op2, 2, R.unfulfilled)
    return world


def _get(client: TestClient, headers: Headers, user: User, path: str, **params: Any) -> Any:
    return client.get(f"/reports/{path}", params=params, headers=headers(user))


def _table(body: dict[str, Any], name: str) -> list[dict[str, Any]]:
    return next(t["rows"] for t in body["tables"] if t["name"] == name)


# --- Acceso (RF25) -------------------------------------------------------------------------------


def test_sin_token_da_401(api_client: TestClient, data: SimpleNamespace) -> None:
    assert api_client.get("/reports/line-plans", params={"id_line": 1}).status_code == 401


def test_cada_rol_ve_solo_sus_lineas(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    line = data.line.id_line
    for user in (data.manager, data.admin, data.tech_a, data.op1):
        assert _get(api_client, auth_headers, user, "line-plans", id_line=line).status_code == 200
    for user in (data.outsider, data.op_off_line):
        assert _get(api_client, auth_headers, user, "line-plans", id_line=line).status_code == 403
    assert (
        _get(api_client, auth_headers, data.admin, "line-plans", id_line=999999).status_code == 404
    )
    assert _get(api_client, auth_headers, data.admin, "line-plans").status_code == 422


# --- RF26 ----------------------------------------------------------------------------------------


def test_planes_de_la_linea_con_creador_fecha_y_parametros(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(api_client, auth_headers, data.op1, "line-plans", id_line=data.line.id_line).json()
    row = _table(body, "plans")[0]
    assert row["id_plan"] == data.plan.id_plan
    assert row["creator"] == data.tech_a.name
    assert row["creation_date"]
    assert (row["preventive_percentage"], row["corrective_percentage"]) == (34, 33)
    assert row["total_task_count"] == 3
    assert body["chart"]["labels"] == [f"Plan {data.plan.id_plan}"]


# --- RF27 ----------------------------------------------------------------------------------------


def test_tareas_mas_ejecutadas_ordenadas_y_con_criticidad(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(
        api_client, auth_headers, data.tech_a, "top-tasks", id_line=data.line.id_line
    ).json()
    rows = _table(body, "tasks")
    assert [r["executions"] for r in rows] == [2, 2, 1]
    assert rows[0]["id_task"] == data.tasks[0].id_task
    assert rows[0]["criticality_level"] == "low"
    assert rows[0]["compliance_rate"] == 100.0
    by_crit = {r["criticality_level"]: r["executions"] for r in _table(body, "by_criticality")}
    assert by_crit == {"low": 2, "medium": 0, "high": 3}
    limited = _get(
        api_client, auth_headers, data.tech_a, "top-tasks", id_line=data.line.id_line, limit=1
    ).json()
    assert len(_table(limited, "tasks")) == 1


def test_planes_no_finales_no_cuentan_en_tareas_mas_ejecutadas(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    session.get(Plan, data.plan.id_plan).status = PlanStatus.rejected  # type: ignore[union-attr]
    session.flush()
    body = _get(api_client, auth_headers, data.admin, "top-tasks", id_line=data.line.id_line).json()
    assert _table(body, "tasks") == []


# --- RF28 ----------------------------------------------------------------------------------------


def test_planes_validados_por_un_revisor(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    session.add(
        Validation(
            id_plan=data.plan.id_plan, id_technician=_tech_id(data.tech_b), observations="Revisado"
        )
    )
    session.flush()
    body = _get(
        api_client,
        auth_headers,
        data.manager,
        "validated-plans",
        id_technician=_tech_id(data.tech_b),
    ).json()
    rows = _table(body, "validations")
    assert len(rows) == 1
    assert rows[0]["observations"] == "Revisado"
    assert rows[0]["validation_date"]
    other = _get(
        api_client,
        auth_headers,
        data.manager,
        "validated-plans",
        id_technician=_tech_id(data.tech_a),
    ).json()
    assert _table(other, "validations") == []
    missing = _get(api_client, auth_headers, data.manager, "validated-plans", id_technician=999999)
    assert missing.status_code == 404


# --- RF29 ----------------------------------------------------------------------------------------


def test_desempeno_de_operarios_en_un_plan(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(
        api_client, auth_headers, data.op1, "operator-performance", id_plan=data.plan.id_plan
    ).json()
    rows = _table(body, "operators")
    op1_high = next(
        r for r in rows if r["operator"] == data.op1.name and r["criticality_level"] == "high"
    )
    assert (op1_high["interventions"], op1_high["fulfilled"], op1_high["compliance_rate"]) == (
        1,
        0,
        0.0,
    )
    totals = {r["criticality_level"]: r for r in _table(body, "by_criticality")}
    assert totals["low"]["compliance_rate"] == 100.0
    assert totals["high"]["interventions"] == 3
    assert totals["high"]["compliance_rate"] == pytest.approx(33.3)
    assert totals["medium"]["compliance_rate"] is None
    denied = _get(
        api_client,
        auth_headers,
        data.op_off_line,
        "operator-performance",
        id_plan=data.plan.id_plan,
    )
    assert denied.status_code == 403
    assert (
        _get(
            api_client, auth_headers, data.admin, "operator-performance", id_plan=999999
        ).status_code
        == 404
    )


# --- RF30 ----------------------------------------------------------------------------------------


def test_comparacion_de_lineas_y_equilibrio(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    other = _make_line(session, data.author, "Línea F")
    _authorize(session, data.tech_a, other.line)
    # Plan desequilibrado: pide 34/33/33 pero solo tiene una tarea preventiva.
    bad = _plan(session, other.line, data.tech_a, [other.tasks[0]])
    body = _get(api_client, auth_headers, data.admin, "lines-comparison").json()
    rows = {r["id_plan"]: r for r in _table(body, "plans")}
    good = rows[data.plan.id_plan]
    assert good["balanced"] is True and good["reasons"] is None
    assert (good["low"], good["medium"], good["high"]) == (1, 0, 2)
    assert good["systems_covered"] == 1
    assert rows[bad.id_plan]["balanced"] is False
    assert "preventive" in rows[bad.id_plan]["reasons"]
    systems = _table(body, "systems")
    assert {(s["id_plan"], s["tasks"]) for s in systems} == {
        (data.plan.id_plan, 3),
        (bad.id_plan, 1),
    }
    only_one = _get(
        api_client, auth_headers, data.admin, "lines-comparison", id_line=data.line.id_line
    ).json()
    assert [r["id_plan"] for r in _table(only_one, "plans")] == [data.plan.id_plan]


def test_comparacion_sin_linea_solo_incluye_las_visibles(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    other = _make_line(session, data.author, "Línea G")
    body = _get(api_client, auth_headers, data.op1, "lines-comparison").json()
    assert {r["line"] for r in _table(body, "plans")} == {data.line.name}
    assert other.line.name not in {r["line"] for r in _table(body, "plans")}


# --- RF31 ----------------------------------------------------------------------------------------


def test_correlacion_entre_criticidad_y_cumplimiento(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(api_client, auth_headers, data.admin, "criticality-performance").json()
    rates = {r["criticality_level"]: r["compliance_rate"] for r in _table(body, "by_criticality")}
    assert rates["low"] == 100.0
    assert rates["high"] == pytest.approx(33.3)
    correlation = _table(body, "correlation")[0]
    assert correlation["interventions"] == 5
    assert correlation["coefficient"] < 0
    assert "negativa" in correlation["interpretation"]


def test_correlacion_sin_variacion_da_datos_insuficientes(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    _do(session, world, world.op1, 0, R.fulfilled)
    body = _get(api_client, auth_headers, world.admin, "criticality-performance").json()
    correlation = _table(body, "correlation")[0]
    assert correlation["coefficient"] is None
    assert correlation["interpretation"] == "datos insuficientes"


def test_tareas_con_mayor_incumplimiento_y_su_creador(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(api_client, auth_headers, data.tech_a, "top-non-compliance").json()
    rows = _table(body, "tasks")
    # Las tres tareas con intervenciones entran en el ranking; la cumplida por todos queda última.
    assert [r["rank"] for r in rows] == [1, 2, 3]
    assert rows[0]["id_task"] == data.tasks[2].id_task
    assert rows[0]["non_compliance_rate"] == 100.0
    assert rows[0]["creator"] == data.author.name
    assert rows[0]["line"] == data.line.name
    assert rows[1]["id_task"] == data.tasks[1].id_task
    assert rows[1]["non_compliance_rate"] == 50.0
    assert rows[2]["id_task"] == data.tasks[0].id_task
    assert rows[2]["non_compliance_rate"] == 0.0


def test_el_ranking_se_limita_a_diez_por_linea(
    api_client: TestClient,
    session: Session,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    from app.db.enums import TaskType
    from app.models.tasks import Task

    extra = []
    for i in range(12):
        task = Task(
            description=f"Extra {i}",
            type=TaskType.preventive,
            criticality_level=Criticality.medium,
            id_equipment=world.tasks[0].id_equipment,
            id_creator_technician=_tech_id(world.author),
        )
        session.add(task)
        extra.append(task)
    session.flush()
    plan = _plan(session, world.line, world.tech_a, [*world.tasks, *extra])
    for task in extra:
        session.add(
            Intervention(
                id_plan=plan.id_plan,
                id_task=task.id_task,
                id_operator=_op_id(world.op1),
                result=R.unfulfilled,
            )
        )
    session.flush()
    rows = _table(_get(api_client, auth_headers, world.admin, "top-non-compliance").json(), "tasks")
    assert len(rows) == 10
    assert rows[-1]["rank"] == 10


# --- RF32 ----------------------------------------------------------------------------------------


def test_operarios_con_reinspeccion_frente_a_su_turno(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    intervention = session.query(Intervention).filter_by(id_operator=_op_id(data.op1)).first()
    assert intervention is not None
    session.add(Reinspection(id_intervention=intervention.id_intervention, reason="Fuga"))
    session.flush()
    body = _get(api_client, auth_headers, data.admin, "reinspection-vs-shift").json()
    rows = _table(body, "operators")
    assert len(rows) == 1
    row = rows[0]
    assert row["operator"] == data.op1.name
    assert row["reinspections"] == 1
    assert row["compliance_rate"] == 50.0  # op1: 1 cumplida de 2
    assert row["shift_compliance_rate"] == 60.0  # turno: 3 cumplidas de 5
    assert row["difference"] == -10.0
    assert row["verdict"] == "por debajo del turno"


def test_sin_reinspecciones_el_reporte_sale_vacio(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    body = _get(api_client, auth_headers, data.admin, "reinspection-vs-shift").json()
    assert _table(body, "operators") == []


# --- RF33 y RF34 ---------------------------------------------------------------------------------


def test_ordenar_por_columna(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    desc = _get(
        api_client,
        auth_headers,
        data.admin,
        "top-tasks",
        id_line=data.line.id_line,
        sort_by="id_task",
        order="desc",
    ).json()
    ids = [r["id_task"] for r in _table(desc, "tasks")]
    assert ids == sorted(ids, reverse=True)
    bad = _get(
        api_client, auth_headers, data.admin, "top-tasks", id_line=data.line.id_line, sort_by="zzz"
    )
    assert bad.status_code == 422
    assert "Opciones" in bad.json()["detail"]
    invalid_order = _get(
        api_client, auth_headers, data.admin, "top-tasks", id_line=data.line.id_line, order="up"
    )
    assert invalid_order.status_code == 422


@pytest.mark.parametrize(
    ("path", "needs_line"),
    [
        ("line-plans", True),
        ("top-tasks", True),
        ("lines-comparison", False),
        ("criticality-performance", False),
        ("top-non-compliance", False),
        ("reinspection-vs-shift", False),
    ],
)
def test_todos_los_reportes_se_exportan_a_pdf_para_cualquier_rol(
    api_client: TestClient,
    data: SimpleNamespace,
    auth_headers: Headers,
    path: str,
    needs_line: bool,
) -> None:
    params: dict[str, Any] = {"format": "pdf"}
    if needs_line:
        params["id_line"] = data.line.id_line
    for user in (data.admin, data.manager, data.tech_a, data.op1):
        response = _get(api_client, auth_headers, user, path, **params)
        assert response.status_code == 200
        assert response.headers["content-type"] == "application/pdf"
        assert "attachment" in response.headers["content-disposition"]
        assert response.content.startswith(b"%PDF")


def test_pdf_de_validaciones_y_desempeno(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    perf = _get(
        api_client,
        auth_headers,
        data.op1,
        "operator-performance",
        id_plan=data.plan.id_plan,
        format="pdf",
    )
    assert perf.content.startswith(b"%PDF")
    validated = _get(
        api_client,
        auth_headers,
        data.admin,
        "validated-plans",
        id_technician=_tech_id(data.tech_b),
        format="pdf",
    )
    assert validated.content.startswith(b"%PDF")


def test_el_operario_no_obtiene_pdf_de_lineas_ajenas(
    api_client: TestClient, data: SimpleNamespace, auth_headers: Headers
) -> None:
    response = _get(
        api_client,
        auth_headers,
        data.op_off_line,
        "line-plans",
        id_line=data.line.id_line,
        format="pdf",
    )
    assert response.status_code == 403


def test_operario_de_otra_linea_ve_solo_la_suya(
    api_client: TestClient, session: Session, data: SimpleNamespace, auth_headers: Headers
) -> None:
    other = _make_line(session, data.author, "Línea H")
    _works_in(session, data.op_off_line, other.line)
    body = _get(api_client, auth_headers, data.op_off_line, "criticality-performance").json()
    assert _table(body, "by_criticality") == []
