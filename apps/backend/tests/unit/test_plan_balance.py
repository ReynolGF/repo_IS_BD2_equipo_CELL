from app.db.enums import TaskType
from app.services.plan_balance import evaluate_balance, real_percentages

P, C, D = TaskType.preventive, TaskType.corrective, TaskType.predictive
THIRDS = {P: 34, C: 33, D: 33}


def test_plan_en_proporcion_cobertura_y_reparto_es_equilibrado() -> None:
    result = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 2, C: 2, D: 2},
        counts_by_equipment={1: 3, 2: 3},
        requested_coverage=2,
    )
    assert result.balanced
    assert result.reasons == []


def test_desviacion_de_hasta_diez_puntos_se_tolera_y_mas_no() -> None:
    # 4/10 preventivas = 40 % frente a 34 %: 6 puntos, tolerado.
    ok = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 4, C: 3, D: 3},
        counts_by_equipment={1: 5, 2: 5},
        requested_coverage=2,
    )
    assert ok.balanced
    # 6/10 = 60 % frente a 34 %: 26 puntos.
    bad = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 6, C: 2, D: 2},
        counts_by_equipment={1: 5, 2: 5},
        requested_coverage=2,
    )
    assert not bad.balanced
    assert any("preventive" in reason for reason in bad.reasons)


def test_la_cobertura_debe_ser_exacta() -> None:
    result = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 2, C: 2, D: 2},
        counts_by_equipment={1: 6},
        requested_coverage=2,
    )
    assert not result.balanced
    assert any("cobertura" in reason for reason in result.reasons)


def test_un_equipo_no_puede_tener_mas_del_doble_de_su_parte() -> None:
    # 3 equipos, 12 tareas: parte equitativa 4, límite 8. Un equipo con 9 incumple.
    result = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 4, C: 4, D: 4},
        counts_by_equipment={1: 9, 2: 2, 3: 1},
        requested_coverage=3,
    )
    assert not result.balanced
    assert any("doble" in reason for reason in result.reasons)
    # Exactamente el doble (8) se admite.
    edge = evaluate_balance(
        requested_percentages=THIRDS,
        counts_by_type={P: 4, C: 4, D: 4},
        counts_by_equipment={1: 8, 2: 2, 3: 2},
        requested_coverage=3,
    )
    assert edge.balanced


def test_porcentajes_reales_de_un_plan_vacio_son_cero() -> None:
    assert real_percentages({}) == {P: 0.0, C: 0.0, D: 0.0}
