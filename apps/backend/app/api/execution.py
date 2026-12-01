"""Asignación de planes, ejecución e intervenciones (RF17 a RF20)."""

from datetime import date

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_operator, require_admin, require_role
from app.core.database import get_db
from app.db.enums import Occupation
from app.models.users import Operator, User
from app.schemas.execution import AssignmentCreate, AssignmentRead, OperatorLinePlans
from app.schemas.infrastructure import LineRead
from app.services import plan_assignments

router = APIRouter(tags=["execution"])

_can_see_assignments = require_role(Occupation.administrator, Occupation.plant_manager)


# --- Asignación (RF17) ------------------------------------------------------------------------


@router.post(
    "/plans/{id_plan}/assignments",
    response_model=AssignmentRead,
    status_code=status.HTTP_201_CREATED,
)
def assign_plan(
    id_plan: int,
    body: AssignmentCreate,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> AssignmentRead:
    """Asigna un plan aprobado a un operario de su línea en una fecha (solo administrador).

    Da 409 si el operario ya tiene otro plan ese día.
    """
    return AssignmentRead.from_assignment(plan_assignments.assign(db, id_plan, body))


@router.get("/plans/{id_plan}/assignments", response_model=list[AssignmentRead])
def list_plan_assignments(
    id_plan: int,
    _user: User = Depends(_can_see_assignments),
    db: Session = Depends(get_db),
) -> list[AssignmentRead]:
    """Lista los operarios asignados al plan (administrador o jefe de planta)."""
    return [AssignmentRead.from_assignment(a) for a in plan_assignments.list_for_plan(db, id_plan)]


@router.delete(
    "/plans/{id_plan}/assignments/{id_operator}/{assignment_date}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def unassign_plan(
    id_plan: int,
    id_operator: int,
    assignment_date: date,
    _admin: User = Depends(require_admin),
    db: Session = Depends(get_db),
) -> None:
    """Quita la asignación (solo administrador). Los planes finalizados no se modifican."""
    plan_assignments.unassign(db, id_plan, id_operator, assignment_date)


# --- Planes del operario (RF18) ---------------------------------------------------------------


@router.get("/operators/me/plans", response_model=list[OperatorLinePlans])
def my_plans(
    from_date: date | None = Query(default=None, description="Solo asignaciones desde esta fecha"),
    operator: Operator = Depends(get_current_operator),
    db: Session = Depends(get_db),
) -> list[OperatorLinePlans]:
    """Planes asignados al operario autenticado, organizados por línea de producción."""
    return [
        OperatorLinePlans(line=LineRead.model_validate(line), plans=items)
        for line, items in plan_assignments.plans_by_line(db, operator, from_date=from_date)
    ]
