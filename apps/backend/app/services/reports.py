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


# --- RF30 ---------------------------------------------------------------------------------------


def lines_comparison_report(
    db: Session, user: User, id_line: int | None, *, only_final: bool
) -> Report:
    """RF30: compara los planes de varias líneas y comprueba los criterios de equilibrio."""
    line_ids = _resolve_lines(db, user, id_line)
    plans = repo.plans_in_lines(db, line_ids, only_final=only_final) if line_ids else []

    by_type: dict[int, dict[TaskType, int]] = defaultdict(lambda: defaultdict(int))
    by_crit: dict[int, dict[Criticality, int]] = defaultdict(lambda: defaultdict(int))
    by_equipment: dict[int, dict[int, int]] = defaultdict(lambda: defaultdict(int))
    equipment_names: dict[int, str] = {}
    system_rows: list[dict[str, Any]] = []
    plan_names = {p.id_plan: p.line for p in plans}
    for c in repo.plan_composition(db, line_ids) if line_ids else []:
        if c.id_plan not in plan_names:
            continue
        by_type[c.id_plan][c.type] += c.tasks
        by_crit[c.id_plan][c.criticality_level] += c.tasks
        by_equipment[c.id_plan][c.id_equipment] += c.tasks
        equipment_names[c.id_equipment] = c.system

    rows: list[dict[str, Any]] = []
    for p in plans:
        requested = {
            TaskType.preventive: p.preventive_percentage,
            TaskType.corrective: p.corrective_percentage,
            TaskType.predictive: p.predictive_percentage,
        }
        verdict = evaluate_balance(
            requested_percentages=requested,
            counts_by_type=by_type[p.id_plan],
            counts_by_equipment=by_equipment[p.id_plan],
            requested_coverage=p.system_coverage,
        )
        real = real_percentages(by_type[p.id_plan])
        rows.append(
            {
                "line": p.line,
                "id_plan": p.id_plan,
                "status": p.status.value,
                "total_task_count": p.total_task_count,
                "low": by_crit[p.id_plan][Criticality.low],
                "medium": by_crit[p.id_plan][Criticality.medium],
                "high": by_crit[p.id_plan][Criticality.high],
                "systems_covered": len(by_equipment[p.id_plan]),
                "system_coverage": p.system_coverage,
                "preventive_real": round(real[TaskType.preventive], 1),
                "corrective_real": round(real[TaskType.corrective], 1),
                "predictive_real": round(real[TaskType.predictive], 1),
                "balanced": verdict.balanced,
                "reasons": "; ".join(verdict.reasons) or None,
            }
        )
        for id_equipment, count in sorted(by_equipment[p.id_plan].items()):
            system_rows.append(
                {
                    "line": p.line,
                    "id_plan": p.id_plan,
                    "system": equipment_names[id_equipment],
                    "tasks": count,
                }
            )

    plan_columns = [
        _col("line", "Línea"),
        _col("id_plan", "Plan", "number"),
        _col("status", "Estado"),
        _col("total_task_count", "Tareas", "number"),
        _col("low", "Baja", "number"),
        _col("medium", "Media", "number"),
        _col("high", "Alta", "number"),
        _col("systems_covered", "Sistemas cubiertos", "number"),
        _col("system_coverage", "Sistemas solicitados", "number"),
        _col("preventive_real", "% preventivo real", "percent"),
        _col("corrective_real", "% correctivo real", "percent"),
        _col("predictive_real", "% predictivo real", "percent"),
        _col("balanced", "Equilibrado", "boolean"),
        _col("reasons", "Motivos"),
    ]
    chart = ReportChart(
        title="Tareas por criticidad en cada plan",
        labels=[f"{r['line']} · plan {r['id_plan']}" for r in rows],
        series=[
            ChartSeries(name="Baja", values=[r["low"] for r in rows]),
            ChartSeries(name="Media", values=[r["medium"] for r in rows]),
            ChartSeries(name="Alta", values=[r["high"] for r in rows]),
        ],
    )
    return _report(
        "Comparación de planes entre líneas",
        {"id_line": id_line, "only_final": only_final},
        [
            _table("plans", "Planes y criterios de equilibrio", plan_columns, rows),
            _table(
                "systems",
                "Distribución de tareas por sistema",
                [
                    _col("line", "Línea"),
                    _col("id_plan", "Plan", "number"),
                    _col("system", "Sistema"),
                    _col("tasks", "Tareas", "number"),
                ],
                system_rows,
            ),
        ],
        chart,
    )


# --- RF31 ---------------------------------------------------------------------------------------


def _describe_correlation(coefficient: float | None) -> str:
    """Interpretación en palabras del coeficiente de Pearson."""
    if coefficient is None:
        return "datos insuficientes"
    magnitude = abs(coefficient)
    if magnitude < 0.1:
        return "sin correlación apreciable"
    strength = "débil" if magnitude < 0.3 else "moderada" if magnitude < 0.6 else "fuerte"
    direction = "positiva" if coefficient > 0 else "negativa"
    return f"{strength} {direction}"


def criticality_performance_report(db: Session, user: User, id_line: int | None) -> Report:
    """RF31 (parte 1): cumplimiento por criticidad y su correlación con ella, por línea."""
    line_ids = _resolve_lines(db, user, id_line)
    data = repo.performance_by_criticality(db, line_ids) if line_ids else []
    rows = [
        {
            "line": r.line,
            "criticality_level": r.criticality_level.value,
            "interventions": r.interventions,
            "fulfilled": r.fulfilled,
            "compliance_rate": _rate(r.fulfilled, r.interventions),
        }
        for r in data
    ]
    rows.sort(
        key=lambda x: (x["line"], _CRITICALITY_ORDER.index(Criticality(x["criticality_level"])))
    )
    names = {r.id_line: r.line for r in data}
    correlation_rows = []
    for c in repo.criticality_correlation(db, line_ids) if line_ids else []:
        coefficient = round(float(c.coefficient), 3) if c.coefficient is not None else None
        correlation_rows.append(
            {
                "line": names.get(c.id_line, str(c.id_line)),
                "interventions": c.interventions,
                "coefficient": coefficient,
                "interpretation": _describe_correlation(coefficient),
            }
        )
    correlation_rows.sort(key=lambda x: x["line"])

    lines = sorted({r["line"] for r in rows})
    chart = ReportChart(
        title="% de cumplimiento por línea y criticidad",
        labels=lines,
        series=[
            ChartSeries(
                name=c.value,
                values=[
                    next(
                        (
                            r["compliance_rate"]
                            for r in rows
                            if r["line"] == ln and r["criticality_level"] == c.value
                        ),
                        None,
                    )
                    for ln in lines
                ],
            )
            for c in _CRITICALITY_ORDER
        ],
    )
    return _report(
        "Cumplimiento de los operarios según la criticidad",
        {"id_line": id_line},
        [
            _table(
                "by_criticality",
                "Cumplimiento por línea y criticidad",
                [
                    _col("line", "Línea"),
                    _col("criticality_level", "Criticidad"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("fulfilled", "Cumplidas", "number"),
                    _col("compliance_rate", "% cumplimiento", "percent"),
                ],
                rows,
            ),
            _table(
                "correlation",
                "Correlación criticidad-cumplimiento (Pearson)",
                [
                    _col("line", "Línea"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("coefficient", "Coeficiente", "number"),
                    _col("interpretation", "Interpretación"),
                ],
                correlation_rows,
            ),
        ],
        chart,
    )


def top_non_compliance_report(db: Session, user: User, id_line: int | None) -> Report:
    """RF31 (parte 2): las 10 tareas con más incumplimiento de cada línea y quién las creó."""
    line_ids = _resolve_lines(db, user, id_line)
    data = repo.task_compliance(db, line_ids) if line_ids else []
    per_line: dict[int, list[dict[str, Any]]] = defaultdict(list)
    for r in data:
        per_line[r.id_line].append(
            {
                "line": r.line,
                "id_task": r.id_task,
                "description": r.description,
                "type": r.type.value,
                "criticality_level": r.criticality_level.value,
                "system": r.system,
                "creator": r.creator,
                "interventions": r.interventions,
                "non_fulfilled": r.interventions - r.fulfilled,
                "non_compliance_rate": round(100 - r.fulfilled * 100 / r.interventions, 1),
            }
        )
    rows: list[dict[str, Any]] = []
    for entries in sorted(per_line.values(), key=lambda e: e[0]["line"]):
        entries.sort(key=lambda e: (-e["non_compliance_rate"], -e["interventions"], e["id_task"]))
        for position, entry in enumerate(entries[:TOP_NON_COMPLIANCE], start=1):
            rows.append({"rank": position, **entry})
    chart = ReportChart(
        title="% de incumplimiento de las tareas del ranking",
        labels=[f"{r['line']} · T{r['id_task']}" for r in rows],
        series=[
            ChartSeries(name="% incumplimiento", values=[r["non_compliance_rate"] for r in rows])
        ],
    )
    return _report(
        "Tareas con mayor tasa de incumplimiento",
        {"id_line": id_line, "top": TOP_NON_COMPLIANCE},
        [
            _table(
                "tasks",
                "Top 10 de incumplimiento por línea",
                [
                    _col("line", "Línea"),
                    _col("rank", "Puesto", "number"),
                    _col("id_task", "Tarea", "number"),
                    _col("description", "Descripción"),
                    _col("type", "Tipo"),
                    _col("criticality_level", "Criticidad"),
                    _col("system", "Sistema"),
                    _col("creator", "Técnico creador"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("non_fulfilled", "No cumplidas", "number"),
                    _col("non_compliance_rate", "% incumplimiento", "percent"),
                ],
                rows,
            )
        ],
        chart,
    )


# --- RF32 ---------------------------------------------------------------------------------------


def reinspection_vs_shift_report(db: Session, user: User, id_line: int | None) -> Report:
    """RF32: operarios que pidieron reinspección frente al promedio de su turno en la línea."""
    line_ids = _resolve_lines(db, user, id_line)
    stats = repo.operator_compliance_by_line(db, line_ids) if line_ids else []
    requested = {
        (r.id_line, r.id_operator): r.reinspections
        for r in (repo.reinspections_by_operator(db, line_ids) if line_ids else [])
    }
    shift_totals: dict[tuple[int, Any], list[int]] = defaultdict(lambda: [0, 0])
    for s in stats:
        shift_totals[(s.id_line, s.shift)][0] += s.interventions
        shift_totals[(s.id_line, s.shift)][1] += s.fulfilled

    rows: list[dict[str, Any]] = []
    for s in stats:
        count = requested.get((s.id_line, s.id_operator))
        if not count:
            continue
        total, fulfilled = shift_totals[(s.id_line, s.shift)]
        own = _rate(s.fulfilled, s.interventions)
        shift_rate = _rate(fulfilled, total)
        difference = (
            round(own - shift_rate, 1) if own is not None and shift_rate is not None else None
        )
        verdict = (
            "sin datos"
            if difference is None
            else "por debajo del turno"
            if difference < 0
            else "por encima del turno"
            if difference > 0
            else "igual al turno"
        )
        rows.append(
            {
                "line": s.line,
                "operator": s.operator,
                "shift": s.shift.value,
                "reinspections": count,
                "interventions": s.interventions,
                "compliance_rate": own,
                "shift_compliance_rate": shift_rate,
                "difference": difference,
                "verdict": verdict,
            }
        )
    rows.sort(key=lambda x: (x["line"], x["operator"]))
    chart = ReportChart(
        title="Cumplimiento del operario frente a su turno",
        labels=[f"{r['line']} · {r['operator']}" for r in rows],
        series=[
            ChartSeries(name="Operario", values=[r["compliance_rate"] for r in rows]),
            ChartSeries(
                name="Promedio del turno", values=[r["shift_compliance_rate"] for r in rows]
            ),
        ],
    )
    return _report(
        "Operarios con reinspección frente al promedio de su turno",
        {"id_line": id_line},
        [
            _table(
                "operators",
                "Operarios que solicitaron reinspección",
                [
                    _col("line", "Línea"),
                    _col("operator", "Operario"),
                    _col("shift", "Turno"),
                    _col("reinspections", "Reinspecciones", "number"),
                    _col("interventions", "Intervenciones", "number"),
                    _col("compliance_rate", "% cumplimiento", "percent"),
                    _col("shift_compliance_rate", "% promedio del turno", "percent"),
                    _col("difference", "Diferencia (puntos)", "number"),
                    _col("verdict", "Resultado"),
                ],
                rows,
            )
        ],
        chart,
    )


# --- Ordenación (RF34) -------------------------------------------------------------------------


def sort_report(report: Report, sort_by: str | None, descending: bool) -> Report:
    """Ordena por la columna indicada las tablas que la tengan; los vacíos van al final.

    Raises:
        BusinessRuleError: Ninguna tabla del reporte tiene esa columna.
    """
    if sort_by is None:
        return report
    sortable = [t for t in report.tables if any(c.key == sort_by for c in t.columns)]
    if not sortable:
        valid = sorted({c.key for t in report.tables for c in t.columns})
        raise BusinessRuleError(f"Columna no válida para ordenar. Opciones: {', '.join(valid)}")

    def key_for(row: dict[str, Any]) -> tuple[bool, Any]:
        value = row.get(sort_by)
        if isinstance(value, str):
            value = value.casefold()
        return (value is None, value)

    for table in sortable:
        present = [r for r in table.rows if r.get(sort_by) is not None]
        missing = [r for r in table.rows if r.get(sort_by) is None]
        present.sort(key=lambda r: key_for(r)[1], reverse=descending)
        table.rows = present + missing
    return report
