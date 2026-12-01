from collections.abc import Callable
from types import SimpleNamespace
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.db.enums import Occupation
from app.models.users import User
from tests.integration.test_execution_api import (
    _assign,
    _intervene,
    _op_id,
    _tech_id,
    world,  # noqa: F401
)

pytestmark = pytest.mark.integration

Headers = Callable[[User], dict[str, str]]


def _setup(client: TestClient, headers: Headers, w: SimpleNamespace) -> int:
    """Asigna el plan a op1 y op2 y deja una intervención de op1; devuelve su id."""
    _assign(client, headers, w, w.op1)
    _assign(client, headers, w, w.op2)
    return int(_intervene(client, headers, w, w.op1, result="partial").json()["id_intervention"])


def _request(
    client: TestClient, headers: Headers, user: User, id_intervention: int, **body: Any
) -> Any:
    payload = {"reason": "Quedó una fuga", **body}
    return client.post(
        f"/interventions/{id_intervention}/reinspections", json=payload, headers=headers(user)
    )


def test_operario_solicita_reinspeccion_de_su_intervencion(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    response = _request(api_client, auth_headers, world.op1, iid)
    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "pending"
    assert body["reason"] == "Quedó una fuga"
    assert body["id_intervention"] == iid
    assert body["id_additional_technician"] is None
    assert body["manual_result"] is None
    assert body["id_resolver_technician"] is None


def test_solo_el_autor_de_la_intervencion_la_pide_y_solo_operarios(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    assert _request(api_client, auth_headers, world.op2, iid).status_code == 403
    for user in (world.tech_a, world.manager, world.admin):
        assert _request(api_client, auth_headers, user, iid).status_code == 403
    assert _request(api_client, auth_headers, world.op1, 999999).status_code == 404
    empty = api_client.post(
        f"/interventions/{iid}/reinspections", json={"reason": " "}, headers=auth_headers(world.op1)
    )
    assert empty.status_code == 422


def test_no_se_duplica_una_solicitud_pendiente(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    assert _request(api_client, auth_headers, world.op1, iid).status_code == 201
    assert _request(api_client, auth_headers, world.op1, iid).status_code == 409
    # Una vez atendida, se puede pedir otra.
    rid = api_client.get("/reinspections", headers=auth_headers(world.op1)).json()["items"][0][
        "id_reinspection"
    ]
    api_client.post(
        f"/reinspections/{rid}/resolve",
        json={"manual_result": "fulfilled"},
        headers=auth_headers(world.tech_a),
    )
    assert _request(api_client, auth_headers, world.op1, iid).status_code == 201


def test_tecnico_adicional_valido_e_invalido(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    # No autorizado en la línea
    bad = _request(
        api_client, auth_headers, world.op1, iid, id_additional_technician=_tech_id(world.outsider)
    )
    assert bad.status_code == 422
    # Inexistente
    ghost = _request(api_client, auth_headers, world.op1, iid, id_additional_technician=999999)
    assert ghost.status_code == 404
    good = _request(
        api_client, auth_headers, world.op1, iid, id_additional_technician=_tech_id(world.tech_b)
    )
    assert good.status_code == 201
    assert good.json()["id_additional_technician"] == _tech_id(world.tech_b)


def test_consulta_segun_rol(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    rid = _request(api_client, auth_headers, world.op1, iid).json()["id_reinspection"]

    for user in (world.op1, world.tech_a, world.tech_b, world.manager, world.admin):
        page = api_client.get("/reinspections", headers=auth_headers(user)).json()
        assert page["total"] == 1
        one = api_client.get(f"/reinspections/{rid}", headers=auth_headers(user))
        assert one.status_code == 200
        assert one.json()["operator_name"] == world.op1.name
    # Quien no tiene relación no ve nada
    for user in (world.op2, world.outsider):
        assert api_client.get("/reinspections", headers=auth_headers(user)).json()["total"] == 0
        assert (
            api_client.get(f"/reinspections/{rid}", headers=auth_headers(user)).status_code == 403
        )
    assert (
        api_client.get("/reinspections/999999", headers=auth_headers(world.admin)).status_code
        == 404
    )
    assert api_client.get("/reinspections").status_code == 401


def test_filtros_de_la_lista(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    rid = _request(api_client, auth_headers, world.op1, iid).json()["id_reinspection"]
    admin = auth_headers(world.admin)
    assert api_client.get("/reinspections?status=pending", headers=admin).json()["total"] == 1
    assert api_client.get("/reinspections?status=attended", headers=admin).json()["total"] == 0
    assert (
        api_client.get(f"/reinspections?id_plan={world.plan.id_plan}", headers=admin).json()[
            "total"
        ]
        == 1
    )
    assert api_client.get("/reinspections?id_plan=999999", headers=admin).json()["total"] == 0
    assert api_client.get("/reinspections?limit=0", headers=admin).status_code == 422
    api_client.post(
        f"/reinspections/{rid}/resolve",
        json={"manual_result": "unfulfilled"},
        headers=auth_headers(world.tech_a),
    )
    assert api_client.get("/reinspections?status=attended", headers=admin).json()["total"] == 1


def test_tecnico_autorizado_resuelve_y_queda_registro(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    rid = _request(api_client, auth_headers, world.op1, iid).json()["id_reinspection"]
    url = f"/reinspections/{rid}/resolve"
    body = {"manual_result": "fulfilled"}

    # Operario, jefe, administrador y técnico ajeno a la línea no pueden
    for user in (world.op1, world.manager, world.admin, world.outsider):
        assert api_client.post(url, json=body, headers=auth_headers(user)).status_code == 403
    assert (
        api_client.post(
            url, json={"manual_result": "nada"}, headers=auth_headers(world.tech_a)
        ).status_code
        == 422
    )

    done = api_client.post(url, json=body, headers=auth_headers(world.tech_b))
    assert done.status_code == 200
    data = done.json()
    assert data["status"] == "attended"
    assert data["manual_result"] == "fulfilled"
    assert data["id_resolver_technician"] == _tech_id(world.tech_b)
    assert data["resolution_date"]
    # El operario consulta el estado y resultado de su solicitud (RF24)
    mine = api_client.get(f"/reinspections/{rid}", headers=auth_headers(world.op1)).json()
    assert mine["status"] == "attended"
    assert mine["manual_result"] == "fulfilled"
    # La intervención original no cambia
    original = api_client.get(
        f"/plans/{world.plan.id_plan}/interventions", headers=auth_headers(world.op1)
    ).json()
    assert original[0]["result"] == "partial"
    # No se resuelve dos veces
    again = api_client.post(url, json=body, headers=auth_headers(world.tech_a))
    assert again.status_code == 409
    assert (
        api_client.post(
            "/reinspections/999999/resolve", json=body, headers=auth_headers(world.tech_a)
        ).status_code
        == 404
    )


def test_operario_desactivado_no_puede_pedir_reinspecciones(
    api_client: TestClient,
    world: SimpleNamespace,
    auth_headers: Headers,
) -> None:
    iid = _setup(api_client, auth_headers, world)
    headers = auth_headers(world.op1)  # token emitido antes de la baja
    api_client.patch(
        f"/users/{world.op1.id_user}", json={"is_active": False}, headers=auth_headers(world.admin)
    )
    assert _op_id(world.op1) > 0
    assert (
        api_client.post(
            f"/interventions/{iid}/reinspections", json={"reason": "x"}, headers=headers
        ).status_code
        == 401
    )
    assert Occupation.operator is world.op1.occupation
