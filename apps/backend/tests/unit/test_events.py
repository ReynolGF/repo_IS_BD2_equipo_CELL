import logging
from types import SimpleNamespace

import pytest

from app.core.events import EventBus, PlanStatusChanged, log_plan_status_change, plan_status_events
from app.db.enums import PlanStatus
from app.services import plan_states


def test_el_bus_avisa_a_todos_los_observadores_en_orden() -> None:
    bus: EventBus[int] = EventBus()
    received: list[str] = []
    bus.subscribe(lambda e: received.append(f"a{e}"))
    bus.subscribe(lambda e: received.append(f"b{e}"))
    bus.publish(1)
    assert received == ["a1", "b1"]


def test_no_se_duplica_un_observador_y_se_puede_quitar() -> None:
    bus: EventBus[int] = EventBus()
    received: list[int] = []
    bus.subscribe(received.append)
    bus.subscribe(received.append)
    bus.publish(1)
    bus.unsubscribe(received.append)
    bus.publish(2)
    assert received == [1]


def test_un_observador_que_falla_no_rompe_a_los_demas(caplog: pytest.LogCaptureFixture) -> None:
    bus: EventBus[int] = EventBus()
    received: list[int] = []

    def broken(_: int) -> None:
        raise RuntimeError("fallo")

    bus.subscribe(broken)
    bus.subscribe(received.append)
    with caplog.at_level(logging.ERROR):
        bus.publish(7)
    assert received == [7]
    assert "Falló un observador" in caplog.text


def test_transition_publica_el_cambio_de_estado() -> None:
    events: list[PlanStatusChanged] = []
    plan_status_events.subscribe(events.append)
    try:
        plan = SimpleNamespace(id_plan=5, status=PlanStatus.generated)
        plan_states.transition(plan, PlanStatus.validated)  # type: ignore[arg-type]
    finally:
        plan_status_events.unsubscribe(events.append)
    assert events == [PlanStatusChanged(5, PlanStatus.generated, PlanStatus.validated)]
    assert plan.status is PlanStatus.validated


def test_una_transicion_prohibida_no_publica_nada() -> None:
    events: list[PlanStatusChanged] = []
    plan_status_events.subscribe(events.append)
    try:
        plan = SimpleNamespace(id_plan=5, status=PlanStatus.completed)
        with pytest.raises(Exception, match="no puede pasar"):
            plan_states.transition(plan, PlanStatus.approved)  # type: ignore[arg-type]
    finally:
        plan_status_events.unsubscribe(events.append)
    assert events == []


def test_el_observador_por_defecto_escribe_en_el_log(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO, logger="app.core.events"):
        log_plan_status_change(PlanStatusChanged(3, PlanStatus.approved, PlanStatus.in_execution))
    assert "Plan 3: approved -> in_execution" in caplog.text
