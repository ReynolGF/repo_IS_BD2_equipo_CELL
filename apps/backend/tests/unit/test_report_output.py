from datetime import UTC, datetime

import pytest

from app.core.exceptions import BusinessRuleError
from app.schemas.reports import (
    ChartSeries,
    Report,
    ReportChart,
    ReportColumn,
    ReportTable,
)
from app.services.report_pdf import format_cell, render_pdf
from app.services.reports import _describe_correlation, sort_report


def _report() -> Report:
    table = ReportTable(
        name="t",
        title="Tabla",
        columns=[
            ReportColumn(key="name", label="Nombre"),
            ReportColumn(key="rate", label="% cumplimiento", type="percent"),
        ],
        rows=[
            {"name": "beta", "rate": 50.0},
            {"name": "Alfa", "rate": None},
            {"name": "gamma", "rate": 80.5},
        ],
    )
    chart = ReportChart(
        title="Gráfico",
        labels=["a", "b", "c"],
        series=[ChartSeries(name="S", values=[1, None, 3])],
    )
    return Report(title="Prueba ñandú", generated_at=datetime.now(UTC), tables=[table], chart=chart)


def test_ordena_ascendente_ignorando_mayusculas_y_vacios_al_final() -> None:
    report = sort_report(_report(), "name", descending=False)
    assert [r["name"] for r in report.tables[0].rows] == ["Alfa", "beta", "gamma"]


def test_ordena_descendente_y_deja_los_vacios_al_final() -> None:
    report = sort_report(_report(), "rate", descending=True)
    assert [r["rate"] for r in report.tables[0].rows] == [80.5, 50.0, None]


def test_columna_inexistente_es_error_de_regla_de_negocio() -> None:
    with pytest.raises(BusinessRuleError) as error:
        sort_report(_report(), "nada", descending=False)
    assert "name" in error.value.detail


def test_sin_columna_no_cambia_el_orden() -> None:
    report = sort_report(_report(), None, descending=False)
    assert [r["name"] for r in report.tables[0].rows] == ["beta", "Alfa", "gamma"]


def test_formato_de_celdas() -> None:
    percent = ReportColumn(key="p", label="p", type="percent")
    assert format_cell(12.34, percent) == "12.3 %"
    assert format_cell(None, percent) == "—"
    assert format_cell(True, ReportColumn(key="b", label="b", type="boolean")) == "Sí"
    when = datetime(2026, 12, 1, 9, 5, tzinfo=UTC)
    assert format_cell(when, ReportColumn(key="d", label="d", type="date")) == "2026-12-01 09:05"


def test_el_pdf_se_genera_con_tablas_y_grafico() -> None:
    content = render_pdf(_report())
    assert content.startswith(b"%PDF")
    assert len(content) > 1000


def test_pdf_de_reporte_vacio() -> None:
    report = _report()
    report.tables[0].rows = []
    report.chart = None
    assert render_pdf(report).startswith(b"%PDF")


@pytest.mark.parametrize(
    ("value", "text"),
    [
        (None, "datos insuficientes"),
        (0.05, "sin correlación apreciable"),
        (-0.2, "débil negativa"),
        (0.45, "moderada positiva"),
        (-0.9, "fuerte negativa"),
    ],
)
def test_interpretacion_del_coeficiente(value: float | None, text: str) -> None:
    assert _describe_correlation(value) == text
