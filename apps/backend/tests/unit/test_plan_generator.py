from collections import Counter

import pytest

from app.db.enums import Criticality, TaskType
from app.generators.plan_generator import (
    Candidate,
    GenerationError,
    GenerationParams,
    generate,
    round_half_up,
)
from app.generators.strategies import (
    MostCriticalRanking,
    ProximityRanking,
    get_strategy,
)

P, C, N = TaskType.preventive, TaskType.corrective, TaskType.predictive
LOW, MED, HIGH = Criticality.low, Criticality.medium, Criticality.high


def _tasks(spec: list[tuple[int, TaskType, Criticality]]) -> list[Candidate]:
    """Crea candidatas numeradas desde 1: cada tupla es (equipo, tipo, criticidad)."""
    return [Candidate(i, eq, t, crit) for i, (eq, t, crit) in enumerate(spec, start=1)]


def _grid(equipment: int = 4, per_type: int = 3) -> list[Candidate]:
    """Cada equipo con ``per_type`` tareas de cada tipo y criticidades rotando."""
    levels = [LOW, MED, HIGH]
    spec = []
    for eq in range(1, equipment + 1):
        for t in (P, C, N):
            for k in range(per_type):
                spec.append((eq, t, levels[(eq + k) % 3]))
    return _tasks(spec)


def _params(
    total: int = 10,
    coverage: int = 3,
    pct: tuple[int, int, int] = (50, 30, 20),
    criticality: Criticality = HIGH,
) -> GenerationParams:
    return GenerationParams(
        criticality=criticality,
        percentages={P: pct[0], C: pct[1], N: pct[2]},
        total=total,
        coverage=coverage,
    )


# --- Redondeo ---------------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("value", "expected"),
    [(33.4, 33), (33.5, 34), (33.6, 34), (0.5, 1), (0.49, 0), (2.5, 3), (100, 100), (0, 0)],
)
def test_redondeo_al_entero_mas_cercano_con_empates_hacia_arriba(
    value: float, expected: int
) -> None:
    assert round_half_up(value) == expected


# --- Cantidad, cobertura, proporción ---------------------------------------------------------


def test_devuelve_exactamente_la_cantidad_y_la_cobertura_pedidas() -> None:
    result = generate(_grid(), _params(total=10, coverage=3))
    assert len(result) == 10
    assert len({c.id_task for c in result}) == 10  # sin repetidas
    assert len({c.id_equipment for c in result}) == 3


@pytest.mark.parametrize("coverage", [1, 2, 4])
def test_la_cobertura_es_exacta(coverage: int) -> None:
    result = generate(_grid(equipment=4), _params(total=8, coverage=coverage))
    assert len({c.id_equipment for c in result}) == coverage


def test_cumple_la_proporcion_por_tipo_cuando_hay_tareas() -> None:
    result = generate(_grid(), _params(total=10, coverage=3, pct=(50, 30, 20)))
    assert Counter(c.type for c in result) == {P: 5, C: 3, N: 2}


def test_proporcion_de_un_tercio_con_suma_99() -> None:
    result = generate(_grid(), _params(total=9, coverage=3, pct=(33, 33, 33)))
    assert Counter(c.type for c in result) == {P: 3, C: 3, N: 3}


def test_un_tipo_con_cero_por_ciento_no_se_usa() -> None:
    result = generate(_grid(), _params(total=6, coverage=2, pct=(60, 40, 0)))
    assert N not in {c.type for c in result}


def test_cuando_falta_un_tipo_se_completa_con_los_otros() -> None:
    # Solo hay 1 tarea predictiva; se piden 20 % de 10 = 2.
    tasks = _tasks([(1, P, HIGH)] * 5 + [(1, C, HIGH)] * 5 + [(1, N, HIGH)])
    result = generate(tasks, _params(total=10, coverage=1, pct=(50, 30, 20)))
    counts = Counter(c.type for c in result)
    assert len(result) == 10
    assert counts[N] == 1
    assert counts[P] + counts[C] == 9


# --- Criticidad y estrategias ----------------------------------------------------------------


def test_proximidad_prefiere_el_nivel_pedido() -> None:
    tasks = _tasks([(1, P, LOW), (1, P, MED), (1, P, HIGH), (1, P, HIGH)])
    result = generate(tasks, _params(total=2, coverage=1, pct=(100, 0, 0), criticality=HIGH))
    assert {c.criticality for c in result} == {HIGH}
    low_result = generate(tasks, _params(total=1, coverage=1, pct=(100, 0, 0), criticality=LOW))
    assert low_result[0].criticality is LOW


def test_proximidad_con_nivel_medio_prefiere_alto_sobre_bajo() -> None:
    tasks = _tasks([(1, P, LOW), (1, P, HIGH), (1, P, MED)])
    result = generate(tasks, _params(total=2, coverage=1, pct=(100, 0, 0), criticality=MED))
    assert {c.criticality for c in result} == {MED, HIGH}


def test_la_estrategia_mas_critica_ignora_el_nivel_pedido() -> None:
    tasks = _tasks([(1, P, LOW), (1, P, MED), (1, P, HIGH)])
    result = generate(
        tasks,
        _params(total=1, coverage=1, pct=(100, 0, 0), criticality=LOW),
        ranking=MostCriticalRanking(),
    )
    assert result[0].criticality is HIGH


def test_registro_de_estrategias() -> None:
    assert isinstance(get_strategy("proximity"), ProximityRanking)
    assert isinstance(get_strategy("most_critical"), MostCriticalRanking)
    with pytest.raises(KeyError):
        get_strategy("inexistente")


# --- Reparto entre equipos y determinismo ---------------------------------------------------


def test_reparte_las_tareas_entre_los_equipos_elegidos() -> None:
    result = generate(
        _grid(equipment=3, per_type=4), _params(total=9, coverage=3, pct=(34, 33, 33))
    )
    per_equipment = Counter(c.id_equipment for c in result)
    assert max(per_equipment.values()) - min(per_equipment.values()) <= 1


def test_es_determinista() -> None:
    tasks = _grid()
    assert generate(tasks, _params()) == generate(list(reversed(tasks)), _params())


def test_prefiere_los_equipos_con_mejores_tareas() -> None:
    tasks = _tasks([(1, P, LOW), (2, P, HIGH), (3, P, HIGH), (4, P, LOW)])
    result = generate(tasks, _params(total=2, coverage=2, pct=(100, 0, 0), criticality=HIGH))
    assert {c.id_equipment for c in result} == {2, 3}


def test_cambia_de_equipo_si_los_mejores_no_suman_tareas_suficientes() -> None:
    # Los equipos 1 y 2 tienen la mejor tarea pero solo 1 tarea cada uno; el 3 tiene 4.
    tasks = _tasks([(1, P, HIGH), (2, P, HIGH)] + [(3, P, LOW)] * 4)
    result = generate(tasks, _params(total=4, coverage=2, pct=(100, 0, 0), criticality=HIGH))
    assert len(result) == 4
    assert len({c.id_equipment for c in result}) == 2
    assert 3 in {c.id_equipment for c in result}


# --- Casos imposibles ------------------------------------------------------------------------


def test_error_si_hay_menos_equipos_que_la_cobertura() -> None:
    with pytest.raises(GenerationError, match="equipos"):
        generate(_grid(equipment=2), _params(total=6, coverage=3))


def test_error_si_no_hay_tareas_suficientes() -> None:
    with pytest.raises(GenerationError, match="tareas utilizables"):
        generate(_grid(equipment=2, per_type=1), _params(total=20, coverage=2))


def test_error_si_las_tareas_son_de_tipos_con_cero_por_ciento() -> None:
    tasks = _tasks([(1, C, HIGH), (2, C, HIGH)])
    with pytest.raises(GenerationError):
        generate(tasks, _params(total=2, coverage=2, pct=(100, 0, 0)))


def test_error_si_la_cobertura_supera_el_total() -> None:
    with pytest.raises(GenerationError, match="cobertura"):
        generate(_grid(), _params(total=2, coverage=3))


def test_error_si_todos_los_porcentajes_son_cero() -> None:
    with pytest.raises(GenerationError):
        generate(_grid(), _params(pct=(0, 0, 0)))
