"""Reportes y consultas (RF25 a RF34).

Todos los endpoints son de lectura y admiten cualquier usuario autenticado; cada rol ve solo sus
líneas (ver ``app.services.reports``). Parámetros comunes:

* ``sort_by`` y ``order``: ordenan una columna del resultado (RF34).
* ``format=pdf``: devuelve el mismo reporte como fichero PDF (RF33).
"""

from typing import Any, Literal

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.users import User
from app.schemas.reports import Report
from app.services import report_pdf, reports

router = APIRouter(prefix="/reports", tags=["reports"])

_PDF_RESPONSE: dict[int | str, dict[str, Any]] = {
    200: {"content": {"application/pdf": {}}, "description": "JSON o PDF"}
}


class ReportOptions:
    """Parámetros de ordenación y formato comunes a todos los reportes."""

    def __init__(
        self,
        sort_by: str | None = Query(None, description="Clave de la columna por la que ordenar"),
        order: Literal["asc", "desc"] = Query("asc", description="Sentido de la ordenación"),
        format: Literal["json", "pdf"] = Query("json", description="Formato de la respuesta"),
    ) -> None:
        """Guarda los parámetros recibidos."""
        self.sort_by = sort_by
        self.descending = order == "desc"
        self.format = format


def _deliver(report: Report, options: ReportOptions, slug: str) -> Report | Response:
    """Ordena el reporte y lo devuelve como JSON o como PDF adjunto."""
    report = reports.sort_report(report, options.sort_by, options.descending)
    if options.format == "pdf":
        return Response(
            content=report_pdf.render_pdf(report),
            media_type="application/pdf",
            headers={"Content-Disposition": f'attachment; filename="reporte-{slug}.pdf"'},
        )
    return report


@router.get("/line-plans", response_model=Report, responses=_PDF_RESPONSE)
def line_plans(
    id_line: int = Query(..., ge=1),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF26: planes generados para una línea, con creador, fecha y parámetros usados."""
    return _deliver(reports.line_plans_report(db, user, id_line), options, "planes-de-linea")


@router.get("/top-tasks", response_model=Report, responses=_PDF_RESPONSE)
def top_tasks(
    id_line: int = Query(..., ge=1),
    limit: int = Query(10, ge=1, le=100),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF27: tareas más ejecutadas en los planes finales de una línea, por criticidad y sistema."""
    report = reports.most_executed_tasks_report(db, user, id_line, limit)
    return _deliver(report, options, "tareas-mas-ejecutadas")


@router.get("/validated-plans", response_model=Report, responses=_PDF_RESPONSE)
def validated_plans(
    id_technician: int = Query(..., ge=1, description="Técnico revisor"),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF28: planes validados por un revisor, con fecha y observaciones."""
    report = reports.validated_plans_report(db, user, id_technician)
    return _deliver(report, options, "planes-validados")


@router.get("/operator-performance", response_model=Report, responses=_PDF_RESPONSE)
def operator_performance(
    id_plan: int = Query(..., ge=1),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF29: desempeño de los operarios en un plan por criticidad, comparando cumplimiento."""
    report = reports.operator_performance_report(db, user, id_plan)
    return _deliver(report, options, "desempeno-operarios")


@router.get("/lines-comparison", response_model=Report, responses=_PDF_RESPONSE)
def lines_comparison(
    id_line: int | None = Query(None, ge=1, description="Una línea; si falta, todas las visibles"),
    only_final: bool = Query(False, description="Solo planes aprobados, en ejecución o completos"),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF30: compara planes entre líneas (sistema, criticidad) y comprueba el equilibrio."""
    report = reports.lines_comparison_report(db, user, id_line, only_final=only_final)
    return _deliver(report, options, "comparacion-de-lineas")


@router.get("/criticality-performance", response_model=Report, responses=_PDF_RESPONSE)
def criticality_performance(
    id_line: int | None = Query(None, ge=1),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF31: correlación entre criticidad de las tareas y cumplimiento de los operarios."""
    report = reports.criticality_performance_report(db, user, id_line)
    return _deliver(report, options, "criticidad-y-cumplimiento")


@router.get("/top-non-compliance", response_model=Report, responses=_PDF_RESPONSE)
def top_non_compliance(
    id_line: int | None = Query(None, ge=1),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF31: las 10 tareas con más incumplimiento por línea, con su técnico creador."""
    report = reports.top_non_compliance_report(db, user, id_line)
    return _deliver(report, options, "mayor-incumplimiento")


@router.get("/reinspection-vs-shift", response_model=Report, responses=_PDF_RESPONSE)
def reinspection_vs_shift(
    id_line: int | None = Query(None, ge=1),
    options: ReportOptions = Depends(),
    user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Report | Response:
    """RF32: operarios que pidieron reinspección frente al promedio de cumplimiento de su turno."""
    report = reports.reinspection_vs_shift_report(db, user, id_line)
    return _deliver(report, options, "reinspecciones-vs-turno")
