from datetime import UTC, datetime
from types import SimpleNamespace
from typing import Any

import pytest
from pydantic import ValidationError

from app.core.exceptions import ConflictError
from app.db.enums import Criticality, DecisionRevision, PlanStatus, TaskType
from app.schemas.plans import PlanGenerate, PlanRead, RevisionCreate, ValidationCreate
from app.services.plan_states import ALLOWED_TRANSITIONS, FINAL_STATES, can_transition, transition


def _generate(**overrides: Any) -> PlanGenerate:
    values: dict[str, Any] = {
        "id_line": 1,
        "criticality_level": "high",
        "preventive_percentage": 50,
        "corrective_percentage": 30,
        "predictive_percentage": 20,
        "system_coverage": 2,
        "total_task_count": 10,
    }
    values.update(overrides)
    return PlanGenerate(**values)


# --- Porcentajes: redondeo y tolerancia 99–101 -----------------------------------------------


def test_porcentajes_enteros_que_suman_100() -> None:
    plan = _generate()
    assert plan.rounded_percentages == {
        TaskType.preventive: 50,
        TaskType.corrective: 30,
        TaskType.predictive: 20,
    }


def test_un_tercio_de_cada_tipo_se_redondea_a_33_y_suma_99() -> None:
    plan = _generate(
        preventive_percentage=33.33, corrective_percentage=33.33, predictive_percentage=33.34
    )
    assert list(plan.rounded_percentages.values()) == [33, 33, 33]


def test_los_empates_se_redondean_hacia_arriba() -> None:
    plan = _generate(
        preventive_percentage=49.5, corrective_percentage=30.5, predictive_percentage=19.5
    )
    assert list(plan.rounded_percentages.values()) == [50, 31, 20]  # suma 101


@pytest.mark.parametrize(
    ("p", "c", "n"),
    [(50, 30, 19), (50, 30, 21), (50, 30, 20)],
)
def test_suma_99_100_y_101_se_aceptan(p: float, c: float, n: float) -> None:
    _generate(preventive_percentage=p, corrective_percentage=c, predictive_percentage=n)


@pytest.mark.parametrize("p, c, n", [(50, 30, 18), (50, 30, 22), (40, 30, 20), (60, 40, 20)])
def test_suma_fuera_de_99_a_101_se_rechaza(p: float, c: float, n: float) -> None:
    with pytest.raises(ValidationError, match="deben sumar"):
        _generate(preventive_percentage=p, corrective_percentage=c, predictive_percentage=n)


def test_la_tolerancia_se_mide_despues_de_redondear() -> None:
    # 49.4 + 30.4 + 19.4 = 99.2 → 49 + 30 + 19 = 98: rechazado.
    with pytest.raises(ValidationError):
        _generate(
            preventive_percentage=49.4, corrective_percentage=30.4, predictive_percentage=19.4
        )
    # 49.6 + 30.4 + 19.4 = 99.4 → 50 + 30 + 19 = 99: aceptado.
    _generate(preventive_percentage=49.6, corrective_percentage=30.4, predictive_percentage=19.4)


@pytest.mark.parametrize("value", [-1, 100.5])
def test_porcentaje_fuera_de_0_a_100_se_rechaza(value: float) -> None:
    with pytest.raises(ValidationError):
        _generate(preventive_percentage=value)


# --- Cobertura, total y tareas elegidas ------------------------------------------------------


def test_la_cobertura_no_puede_superar_el_total() -> None:
    with pytest.raises(ValidationError, match="cobertura"):
        _generate(system_coverage=11, total_task_count=10)


@pytest.mark.parametrize("field, value", [("system_coverage", 0), ("total_task_count", 0)])
def test_cobertura_y_total_deben_ser_positivos(field: str, value: int) -> None:
    with pytest.raises(ValidationError):
        _generate(**{field: value})


def test_task_ids_repetidos_o_vacios_se_rechazan() -> None:
    with pytest.raises(ValidationError):
        _generate(task_ids=[1, 1, 2])
    with pytest.raises(ValidationError):
        _generate(task_ids=[])
    assert _generate(task_ids=[1, 2, 3]).task_ids == [1, 2, 3]


def test_estrategia_desconocida_se_rechaza() -> None:
    with pytest.raises(ValidationError):
        _generate(strategy="al_azar")


# --- Revisión y validación -------------------------------------------------------------------


def test_pedir_plan_nuevo_exige_criterios() -> None:
    with pytest.raises(ValidationError, match="criterios"):
        RevisionCreate(decision="request_new_plan")
    review = RevisionCreate(decision="request_new_plan", new_generation_criteria="  Más tareas ")
    assert review.new_generation_criteria == "Más tareas"


def test_aprobar_no_admite_criterios() -> None:
    with pytest.raises(ValidationError, match="solo se indican"):
        RevisionCreate(decision="approve", new_generation_criteria="algo")
    assert RevisionCreate(decision="approve").decision is DecisionRevision.approve


def test_observaciones_vacias_se_guardan_como_ausentes() -> None:
    assert ValidationCreate(observations="   ").observations is None
    assert ValidationCreate(observations=" ok  bien ").observations == "ok bien"


# --- Lectura de planes: estado visual «asignado» ----------------------------------------------


def _plan_read(assignments: list[object]) -> PlanRead:
    plan = SimpleNamespace(
        id_plan=1,
        creation_date=datetime(2026, 6, 1, tzinfo=UTC),
        status=PlanStatus.approved,
        criticality_level=Criticality.high,
        preventive_percentage=50,
        corrective_percentage=30,
        predictive_percentage=20,
        system_coverage=2,
        total_task_count=10,
        id_line=1,
        id_creator_technician=10,
        id_origin_revision=None,
        assignments=assignments,
        line=SimpleNamespace(name="Línea 1"),
        creator_technician=SimpleNamespace(user=SimpleNamespace(name="Laura Técnica")),
    )
    return PlanRead.from_plan(plan)  # type: ignore[arg-type]


def test_plan_read_indica_si_tiene_asignaciones() -> None:
    assert _plan_read([]).is_assigned is False
    assert _plan_read([object()]).is_assigned is True


# --- Máquina de estados ----------------------------------------------------------------------


def test_todos_los_estados_tienen_su_fila_en_la_tabla() -> None:
    assert set(ALLOWED_TRANSITIONS) == set(PlanStatus)


def test_flujo_normal_de_estados() -> None:
    path = [
        PlanStatus.generated,
        PlanStatus.validated,
        PlanStatus.approved,
        PlanStatus.in_execution,
        PlanStatus.completed,
    ]
    for current, new in zip(path, path[1:], strict=False):
        assert can_transition(current, new)


def test_un_plan_validado_puede_ser_rechazado() -> None:
    assert can_transition(PlanStatus.validated, PlanStatus.rejected)


@pytest.mark.parametrize("final", sorted(FINAL_STATES))
def test_los_estados_finales_no_admiten_ningun_cambio(final: PlanStatus) -> None:
    plan = SimpleNamespace(id_plan=1, status=final)
    for new in PlanStatus:
        assert not can_transition(final, new)
        with pytest.raises(ConflictError):
            transition(plan, new)  # type: ignore[arg-type]
    assert plan.status is final


def test_no_se_puede_saltar_estados_ni_retroceder() -> None:
    assert not can_transition(PlanStatus.generated, PlanStatus.approved)
    assert not can_transition(PlanStatus.generated, PlanStatus.rejected)
    assert not can_transition(PlanStatus.approved, PlanStatus.validated)
    assert not can_transition(PlanStatus.in_execution, PlanStatus.approved)


def test_transition_cambia_el_estado() -> None:
    plan = SimpleNamespace(id_plan=1, status=PlanStatus.generated)
    transition(plan, PlanStatus.validated)  # type: ignore[arg-type]
    assert plan.status is PlanStatus.validated
