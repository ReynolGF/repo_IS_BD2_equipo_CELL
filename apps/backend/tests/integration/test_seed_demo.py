import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.events import PlanStatusChanged, plan_status_events
from app.db.enums import PlanStatus
from app.models.infrastructure import ProductionLine
from app.models.plans import Plan
from app.models.users import User
from app.scripts.seed_demo import ADMIN_EMAIL, DEFAULT_PASSWORD, seed

pytestmark = pytest.mark.integration


def _login(client: TestClient, email: str) -> dict[str, str]:
    response = client.post("/auth/login", json={"email": email, "password": DEFAULT_PASSWORD})
    assert response.status_code == 200
    return {"Authorization": f"Bearer {response.json()['access_token']}"}


def test_la_demostracion_se_carga_una_sola_vez(session: Session) -> None:
    created = seed(session)
    assert created is not None
    assert created["lineas"] == 2
    assert session.scalar(select(func.count()).select_from(User)) == 8
    assert seed(session) is None
    assert session.scalar(select(func.count()).select_from(User)) == 8


def test_los_usuarios_demo_inician_sesion_y_los_reportes_tienen_datos(
    api_client: TestClient, session: Session
) -> None:
    seed(session)
    headers = _login(api_client, ADMIN_EMAIL)
    line = session.scalars(select(ProductionLine).order_by(ProductionLine.id_line)).first()
    assert line is not None
    plans = api_client.get(
        "/reports/line-plans", params={"id_line": line.id_line}, headers=headers
    ).json()
    assert len(plans["tables"][0]["rows"]) == 1
    reins = api_client.get("/reports/reinspection-vs-shift", headers=headers).json()
    assert len(reins["tables"][0]["rows"]) == 1
    top = api_client.get("/reports/top-non-compliance", headers=headers).json()
    assert top["tables"][0]["rows"]
    operator_headers = _login(api_client, "operario1@demo.cell")
    assert (
        api_client.get(
            "/reports/line-plans", params={"id_line": line.id_line}, headers=operator_headers
        ).status_code
        == 200
    )


def test_validar_un_plan_avisa_a_los_observadores(api_client: TestClient, session: Session) -> None:
    seed(session)
    generated = session.scalars(select(Plan).where(Plan.status == PlanStatus.generated)).one()
    events: list[PlanStatusChanged] = []
    plan_status_events.subscribe(events.append)
    try:
        response = api_client.post(
            f"/plans/{generated.id_plan}/validate",
            json={"observations": "Visto bueno"},
            headers=_login(api_client, "tecnico1@demo.cell"),
        )
    finally:
        plan_status_events.unsubscribe(events.append)
    assert response.status_code == 200
    assert events == [
        PlanStatusChanged(generated.id_plan, PlanStatus.generated, PlanStatus.validated)
    ]
