"""Reportes y consultas (RF25 a RF32) y ordenación de columnas (RF34).

Cada función devuelve un ``Report`` con tablas y, si procede, datos de gráfico. La exportación a
PDF (RF33) está en ``app.services.report_pdf`` y trabaja sobre ese mismo ``Report``, así que lo
que se descarga es exactamente lo que se ve.

Visibilidad (RF25): administradores, jefes de planta ven todas las líneas; un técnico, las líneas
en las que está autorizado; un operario, las líneas a las que está asignado.

Métrica de cumplimiento (acordada): intervenciones ``fulfilled`` entre intervenciones
registradas. Una tarea sin intervención no cuenta como incumplida (RF20).
"""

from collections import defaultdict
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.exceptions import BusinessRuleError, NotFoundError, PermissionDeniedError
from app.db.enums import Criticality, Occupation, TaskType
from app.models.infrastructure import (
    LineAssignment,
    LineAuthorization,
    ProductionLine,
)
from app.models.plans import Plan
from app.models.users import Technician, User
from app.repositories import reports as repo
from app.schemas.reports import (
    ChartSeries,
    ColumnType,
    Report,
    ReportChart,
    ReportColumn,
    ReportTable,
)
from app.services.plan_balance import evaluate_balance, real_percentages

TOP_NON_COMPLIANCE = 10

_CRITICALITY_ORDER = (Criticality.low, Criticality.medium, Criticality.high)


# --- Utilidades --------------------------------------------------------------------------------


def _col(key: str, label: str, type_: ColumnType = "text") -> ReportColumn:
    return ReportColumn(key=key, label=label, type=type_)


def _table(
    name: str, title: str, columns: list[ReportColumn], rows: list[dict[str, Any]]
) -> ReportTable:
    return ReportTable(name=name, title=title, columns=columns, rows=rows)


def _rate(fulfilled: int, total: int) -> float | None:
    """Porcentaje de cumplimiento (0 a 100) o ``None`` si no hay intervenciones."""
    return round(fulfilled * 100 / total, 1) if total else None


def _report(
    title: str,
    filters: dict[str, Any],
    tables: list[ReportTable],
    chart: ReportChart | None = None,
) -> Report:
    return Report(
        title=title, generated_at=datetime.now(UTC), filters=filters, tables=tables, chart=chart
    )


# --- Visibilidad por rol (RF25) ----------------------------------------------------------------


def _visible_line_ids(db: Session, user: User) -> set[int] | None:
    """Líneas que el usuario puede consultar; ``None`` significa todas."""
    if user.occupation is Occupation.operator and user.operator is not None:
        return set(
            db.scalars(
                select(LineAssignment.id_line).where(
                    LineAssignment.id_operator == user.operator.id_operator
                )
            )
        )
    if user.occupation is Occupation.technician and user.technician is not None:
        return set(
            db.scalars(
                select(LineAuthorization.id_line).where(
                    LineAuthorization.id_technician == user.technician.id_technician
                )
            )
        )
    return None


def _check_line_access(db: Session, user: User, id_line: int) -> ProductionLine:
    """Devuelve la línea si existe y el usuario puede verla (404 / 403 en caso contrario)."""
    line = db.get(ProductionLine, id_line)
    if line is None:
        raise NotFoundError("La línea de producción no existe")
    visible = _visible_line_ids(db, user)
    if visible is not None and id_line not in visible:
        raise PermissionDeniedError("No tienes acceso a los reportes de esa línea")
    return line


def _resolve_lines(db: Session, user: User, id_line: int | None) -> list[int]:
    """Líneas a incluir: la indicada (con control de acceso) o todas las visibles."""
    if id_line is not None:
        _check_line_access(db, user, id_line)
        return [id_line]
    visible = _visible_line_ids(db, user)
    if visible is None:
        return list(db.scalars(select(ProductionLine.id_line).order_by(ProductionLine.id_line)))
    return sorted(visible)


# --- RF26 ---------------------------------------------------------------------------------------


def line_plans_report(db: Session, user: User, id_line: int) -> Report:
    """RF26: planes generados para una línea, con creador, fecha y parámetros."""
    line = _check_line_access(db, user, id_line)
    rows = [
        {
            "id_plan": r.id_plan,
            "creator": r.creator,
            "creation_date": r.creation_date,
            "status": r.status.value,
            "criticality_level": r.criticality_level.value,
            "preventive_percentage": r.preventive_percentage,
            "corrective_percentage": r.corrective_percentage,
            "predictive_percentage": r.predictive_percentage,
            "system_coverage": r.system_coverage,
            "total_task_count": r.total_task_count,
        }
        for r in repo.plans_of_line(db, id_line)
    ]
    columns = [
        _col("id_plan", "Plan", "number"),
        _col("creator", "Creador"),
        _col("creation_date", "Fecha de creación", "date"),
        _col("status", "Estado"),
        _col("criticality_level", "Criticidad"),
        _col("preventive_percentage", "% preventivo", "number"),
        _col("corrective_percentage", "% correctivo", "number"),
        _col("predictive_percentage", "% predictivo", "number"),
        _col("system_coverage", "Sistemas cubiertos", "number"),
        _col("total_task_count", "Total de tareas", "number"),
    ]
    chart = ReportChart(
        title="Distribución de tipos solicitada por plan",
        labels=[f"Plan {r['id_plan']}" for r in rows],
        series=[
            ChartSeries(name="Preventivo", values=[r["preventive_percentage"] for r in rows]),
            ChartSeries(name="Correctivo", values=[r["corrective_percentage"] for r in rows]),
            ChartSeries(name="Predictivo", values=[r["predictive_percentage"] for r in rows]),
        ],
    )
    return _report(
        f"Planes generados de la línea {line.name}",
        {"id_line": id_line},
        [_table("plans", "Planes de la línea", columns, rows)],
        chart,
    )


# --- RF27 ---------------------------------------------------------------------------------------


def most_executed_tasks_report(db: Session, user: User, id_line: int, limit: int) -> Report:
    """RF27: tareas más ejecutadas en los planes finales de una línea."""
    line = _check_line_access(db, user, id_line)
    data = repo.most_executed_tasks(db, id_line, limit)
    rows = [
        {
            "id_task": r.id_task,
            "description": r.description,
            "type": r.type.value,
            "criticality_level": r.criticality_level.value,
            "system": r.system,
            "executions": r.executions,
            "fulfilled": r.fulfilled,
            "compliance_rate": _rate(r.fulfilled, r.executions),
        }
        for r in data
    ]
    columns = [
        _col("id_task", "Tarea", "number"),
        _col("description", "Descripción"),
        _col("type", "Tipo"),
        _col("criticality_level", "Criticidad"),
        _col("system", "Sistema"),
        _col("executions", "Ejecuciones", "number"),
        _col("fulfilled", "Cumplidas", "number"),
        _col("compliance_rate", "% cumplimiento", "percent"),
    ]
    by_criticality: dict[str, int] = defaultdict(int)
    for r in rows:
        by_criticality[r["criticality_level"]] += r["executions"]
    summary: list[dict[str, Any]] = [
        {"criticality_level": c.value, "executions": by_criticality.get(c.value, 0)}
        for c in _CRITICALITY_ORDER
    ]
    chart = ReportChart(
        title="Ejecuciones por criticidad",
        labels=[s["criticality_level"] for s in summary],
        series=[ChartSeries(name="Ejecuciones", values=[s["executions"] for s in summary])],
    )
    return _report(
        f"Tareas más ejecutadas de la línea {line.name}",
        {"id_line": id_line, "limit": limit},
        [
            _table("tasks", "Tareas más ejecutadas", columns, rows),
            _table(
                "by_criticality",
                "Ejecuciones por criticidad",
                [
                    _col("criticality_level", "Criticidad"),
                    _col("executions", "Ejecuciones", "number"),
                ],
                summary,
            ),
        ],
        chart,
    )


# --- RF28 ---------------------------------------------------------------------------------------


def validated_plans_report(db: Session, user: User, id_technician: int) -> Report:
    """RF28: planes validados por un revisor, con fecha y observaciones."""
    technician = db.get(Technician, id_technician)
    if technician is None:
        raise NotFoundError("El técnico no existe")
    line_ids = _resolve_lines(db, user, None)
    rows = [
        {
            "id_plan": r.id_plan,
            "line": r.line,
            "status": r.status.value,
            "validation_date": r.validation_date,
            "observations": r.observations,
        }
        for r in repo.validations_by_reviewer(db, id_technician, line_ids)
    ]
    columns = [
        _col("id_plan", "Plan", "number"),
        _col("line", "Línea"),
        _col("status", "Estado actual"),
        _col("validation_date", "Fecha de validación", "date"),
        _col("observations", "Observaciones"),
    ]
    return _report(
        f"Planes validados por {technician.user.name}",
        {"id_technician": id_technician},
        [_table("validations", "Validaciones", columns, rows)],
    )


# --- RF29 ---------------------------------------------------------------------------------------


def operator_performance_report(db: Session, user: User, id_plan: int) -> Report:
    """RF29: desempeño de los operarios en un plan por criticidad, comparando cumplimiento."""
    plan = db.get(Plan, id_plan)
    if plan is None:
        raise NotFoundError("El plan no existe")
    _check_line_access(db, user, plan.id_line)
    data = repo.operator_performance_in_plan(db, id_plan)

    rows = [
        {
            "operator": r.operator,
            "criticality_level": r.criticality_level.value,
            "interventions": r.interventions,
            "fulfilled": r.fulfilled,
            "compliance_rate": _rate(r.fulfilled, r.interventions),
        }
        for r in data
    ]
    rows.sort(
        key=lambda x: (x["operator"], _CRITICALITY_ORDER.index(Criticality(x["criticality_level"])))
    )

    totals: dict[str, list[int]] = {c.value: [0, 0] for c in _CRITICALITY_ORDER}
    for r in data:
        totals[r.criticality_level.value][0] += r.interventions
        totals[r.criticality_level.value][1] += r.fulfilled
    comparison = [
        {
            "criticality_level": c,
            "interventions": t[0],
            "fulfilled": t[1],
            "compliance_rate": _rate(t[1], t[0]),
        }
        for c, t in totals.items()
    ]

    operators = sorted({r["operator"] for r in rows})
    chart = ReportChart(
        title="% de cumplimiento por operario y criticidad",
        labels=operators,
        series=[
            ChartSeries(
                name=c.value,
                values=[
                    next(
                        (
                            r["compliance_rate"]
                            for r in rows
                            if r["operator"] == op and r["criticality_level"] == c.value
                        ),
                        None,
                    )
                    for op in operators
                ],
            )
            for c in _CRITICALITY_ORDER
        ],
    )
    return _report(
        f"Desempeño de operarios en el plan {id_plan}",
        {"id_plan": id_plan},
        [
            _table(
                "operators",
                "Cumplimiento por operario y criticidad",
                [
                    _col("operator", "Operario"),
                    _col("criticality_level", "Criticidad"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("fulfilled", "Cumplidas", "number"),
                    _col("compliance_rate", "% cumplimiento", "percent"),
                ],
                rows,
            ),
            _table(
                "by_criticality",
                "Comparación por criticidad (todos los operarios)",
                [
                    _col("criticality_level", "Criticidad"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("fulfilled", "Cumplidas", "number"),
                    _col("compliance_rate", "% cumplimiento", "percent"),
                ],
                comparison,
            ),
        ],
        chart,
    )