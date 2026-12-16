"""Carga datos de demostración: usuarios, líneas, equipos, tareas, planes e intervenciones (F1-11).

Uso (desde ``apps/backend``, con las migraciones aplicadas)::

    python -m app.scripts.seed_demo

Es idempotente: si ya existe el administrador de la demostración no hace nada. Todos los usuarios
comparten la contraseña indicada con ``--password`` (por defecto ``demo-clave-1``). Es solo para
demostraciones y desarrollo: no la uses en un entorno real.
"""

import argparse
import sys
from datetime import date
from typing import Any

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.db.enums import (
    Criticality,
    InterventionResult,
    Occupation,
    PlanStatus,
    Shift,
    TaskType,
)
from app.models.execution import Intervention, Reinspection
from app.models.infrastructure import (
    EquipmentLineMembership,
    EquipmentSystem,
    LineAssignment,
    LineAuthorization,
    ProductionLine,
)
from app.models.plans import Plan, PlanOperatorAssignment, TaskPlanMembership, Validation
from app.models.tasks import Task
from app.models.users import Administrator, Operator, PlantManager, Technician, User
from app.repositories import users as users_repo

ADMIN_EMAIL = "admin@demo.cell"
DEFAULT_PASSWORD = "demo-clave-1"  # noqa: S105  (solo demostración)

_TYPES = (TaskType.preventive, TaskType.corrective, TaskType.predictive)
_CRITICALITIES = (Criticality.high, Criticality.medium, Criticality.low)
_R = InterventionResult


def _user(
    db: Session, password_hash: str, name: str, email: str, occupation: Occupation, **profile: Any
) -> User:
    """Crea un usuario con su fila de subtipo."""
    user = User(name=name, email=email, password_hash=password_hash, occupation=occupation)
    if occupation is Occupation.technician:
        user.technician = Technician(specialty=profile["specialty"])
    elif occupation is Occupation.operator:
        user.operator = Operator(age=profile["age"], shift=profile["shift"])
    elif occupation is Occupation.plant_manager:
        user.manager = PlantManager()
    else:
        user.admin = Administrator()
    db.add(user)
    db.flush()
    return user


def _line(
    db: Session, name: str, process: str, equipment_names: list[str], creator: Technician
) -> tuple[ProductionLine, list[Task]]:
    """Crea una línea con sus equipos y una tarea de cada tipo por equipo."""
    line = ProductionLine(name=name, production_process=process)
    db.add(line)
    db.flush()
    tasks: list[Task] = []
    for e_index, equipment_name in enumerate(equipment_names):
        equipment = EquipmentSystem(name=equipment_name, description=f"Equipo de {name}")
        db.add(equipment)
        db.flush()
        db.add(EquipmentLineMembership(id_line=line.id_line, id_equipment=equipment.id_equipment))
        for t_index, task_type in enumerate(_TYPES):
            task = Task(
                description=f"{task_type.value.capitalize()} de {equipment_name}",
                type=task_type,
                criticality_level=_CRITICALITIES[(e_index + t_index) % 3],
                id_equipment=equipment.id_equipment,
                id_creator_technician=creator.id_technician,
            )
            db.add(task)
            tasks.append(task)
    db.flush()
    return line, tasks


def _plan(
    db: Session,
    line: ProductionLine,
    creator: Technician,
    tasks: list[Task],
    status: PlanStatus,
) -> Plan:
    """Crea un plan con 34/33/33 de preventivo/correctivo/predictivo sobre las tareas dadas."""
    plan = Plan(
        status=status,
        criticality_level=Criticality.medium,
        preventive_percentage=34,
        corrective_percentage=33,
        predictive_percentage=33,
        system_coverage=len({t.id_equipment for t in tasks}),
        total_task_count=len(tasks),
        id_line=line.id_line,
        id_creator_technician=creator.id_technician,
    )
    db.add(plan)
    db.flush()
    for task in tasks:
        db.add(TaskPlanMembership(id_plan=plan.id_plan, id_task=task.id_task))
    db.flush()
    return plan


def seed(db: Session, password: str = DEFAULT_PASSWORD) -> dict[str, int] | None:
    """Carga los datos de demostración y devuelve cuántas filas creó de cada tipo.

    Devuelve ``None`` sin tocar nada si la demostración ya estaba cargada.
    """
    if users_repo.get_by_email(db, ADMIN_EMAIL) is not None:
        return None
    hashed = hash_password(password)

    _user(db, hashed, "Administrador Demo", ADMIN_EMAIL, Occupation.administrator)
    _user(db, hashed, "Jefa de Planta Demo", "jefe@demo.cell", Occupation.plant_manager)
    tech1 = _user(
        db, hashed, "Técnico Uno", "tecnico1@demo.cell", Occupation.technician, specialty="mecánica"
    )
    tech2 = _user(
        db,
        hashed,
        "Técnico Dos",
        "tecnico2@demo.cell",
        Occupation.technician,
        specialty="eléctrica",
    )
    operators = [
        _user(db, hashed, name, f"operario{i}@demo.cell", Occupation.operator, age=age, shift=shift)
        for i, (name, age, shift) in enumerate(
            [
                ("Operario Uno", 28, Shift.morning),
                ("Operario Dos", 35, Shift.morning),
                ("Operario Tres", 41, Shift.afternoon),
                ("Operario Cuatro", 30, Shift.night),
            ],
            start=1,
        )
    ]
    assert tech1.technician is not None and tech2.technician is not None  # para mypy
    t1, t2 = tech1.technician, tech2.technician
    ops = [o.operator for o in operators if o.operator is not None]

    line1, tasks1 = _line(db, "Línea de Embotellado", "Embotellado", ["Llenadora", "Tapadora"], t1)
    line2, tasks2 = _line(db, "Línea de Empaque", "Empaque", ["Cinta", "Selladora"], t2)

    for technician, line in ((t1, line1), (t2, line1), (t2, line2), (t1, line2)):
        db.add(
            LineAuthorization(
                id_technician=technician.id_technician,
                id_line=line.id_line,
                can_generate=True,
                can_validate=True,
            )
        )
    for operator, line in ((ops[0], line1), (ops[1], line1), (ops[2], line2), (ops[3], line2)):
        db.add(LineAssignment(id_operator=operator.id_operator, id_line=line.id_line))
    db.flush()

    approved = _plan(db, line1, t1, tasks1, PlanStatus.in_execution)
    _plan(db, line2, t2, tasks2, PlanStatus.generated)
    db.add(
        Validation(
            id_plan=approved.id_plan, id_technician=t2.id_technician, observations="Correcto"
        )
    )
    db.add(
        PlanOperatorAssignment(
            id_operator=ops[0].id_operator, assignment_date=date.today(), id_plan=approved.id_plan
        )
    )
    db.flush()

    # Operario Uno cumple poco en lo crítico; Operario Dos cumple casi todo.
    results = {
        ops[0].id_operator: [
            _R.fulfilled,
            _R.partial,
            _R.unfulfilled,
            _R.fulfilled,
            _R.partial,
            _R.fulfilled,
        ],
        ops[1].id_operator: [
            _R.fulfilled,
            _R.fulfilled,
            _R.fulfilled,
            _R.partial,
            _R.fulfilled,
            _R.fulfilled,
        ],
    }
    interventions: list[Intervention] = []
    for id_operator, outcomes in results.items():
        for task, result in zip(tasks1, outcomes, strict=True):
            item = Intervention(
                id_plan=approved.id_plan,
                id_task=task.id_task,
                id_operator=id_operator,
                result=result,
            )
            db.add(item)
            interventions.append(item)
    db.flush()
    db.add(
        Reinspection(
            id_intervention=interventions[2].id_intervention, reason="Quedó una fuga sin resolver"
        )
    )
    db.commit()
    return {
        "usuarios": 8,
        "lineas": 2,
        "equipos": 4,
        "tareas": len(tasks1) + len(tasks2),
        "planes": 2,
        "intervenciones": len(interventions),
    }


def main(argv: list[str] | None = None) -> int:
    """Carga la demostración y devuelve el código de salida."""
    parser = argparse.ArgumentParser(description="Carga datos de demostración.")
    parser.add_argument(
        "--password", default=DEFAULT_PASSWORD, help="Contraseña de todos los usuarios"
    )
    args = parser.parse_args(argv)
    with SessionLocal() as db:
        created = seed(db, args.password)
    if created is None:
        print(f"La demostración ya está cargada ({ADMIN_EMAIL} existe). No se cambió nada.")
        return 0
    print("Demostración cargada:", ", ".join(f"{n} {k}" for k, n in created.items()))
    print(f"Usuarios: {ADMIN_EMAIL}, jefe@demo.cell, tecnico1@demo.cell, operario1@demo.cell…")
    print(f"Contraseña: {args.password}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
