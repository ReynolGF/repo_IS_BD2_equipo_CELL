"""Exportación de un reporte a PDF (RF33).

Se dibuja el mismo ``Report`` que devuelve la API (título, filtros, tablas y gráfico), así que el
PDF refleja exactamente lo que el usuario ve y ordenó (RF34).
"""

from datetime import datetime
from io import BytesIO
from typing import Any
from xml.sax.saxutils import escape

from reportlab.graphics.charts.barcharts import VerticalBarChart
from reportlab.graphics.charts.legends import Legend
from reportlab.graphics.shapes import Drawing
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import ParagraphStyle, getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.schemas.reports import Report, ReportChart, ReportColumn, ReportTable

_SERIES_COLORS = [
    colors.HexColor("#2563eb"),
    colors.HexColor("#f59e0b"),
    colors.HexColor("#dc2626"),
]
_MAX_BARS = 30


def format_cell(value: Any, column: ReportColumn) -> str:
    """Texto de una celda según el tipo de su columna."""
    if value is None:
        return "—"
    if column.type == "boolean":
        return "Sí" if value else "No"
    if column.type == "date" and isinstance(value, datetime):
        return value.strftime("%Y-%m-%d %H:%M")
    if column.type == "percent":
        return f"{value:.1f} %"
    return str(value)


def _table_flowable(table: ReportTable, cell_style: ParagraphStyle, width: float) -> Table:
    header = [Paragraph(f"<b>{escape(c.label)}</b>", cell_style) for c in table.columns]
    body = [
        [Paragraph(escape(format_cell(row.get(c.key), c)), cell_style) for c in table.columns]
        for row in table.rows
    ]
    if not body:
        body = [[Paragraph("Sin resultados", cell_style)] + [""] * (len(table.columns) - 1)]
    flowable = Table([header, *body], colWidths=[width / len(table.columns)] * len(table.columns))
    flowable.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#e5e7eb")),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#9ca3af")),
                ("VALIGN", (0, 0), (-1, -1), "TOP"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#f9fafb")]),
            ]
        )
    )
    flowable.repeatRows = 1
    return flowable


def _chart_flowable(chart: ReportChart, width: float) -> Drawing | None:
    labels = chart.labels[:_MAX_BARS]
    if not labels or not chart.series:
        return None
    drawing = Drawing(width, 7 * cm)
    bars = VerticalBarChart()
    bars.x, bars.y, bars.width, bars.height = 40, 50, width - 80, 5 * cm
    bars.data = [[v or 0 for v in s.values[:_MAX_BARS]] for s in chart.series]
    bars.categoryAxis.categoryNames = [
        label if len(label) <= 18 else label[:17] + "…" for label in labels
    ]
    bars.categoryAxis.labels.angle = 30
    bars.categoryAxis.labels.boxAnchor = "ne"
    bars.categoryAxis.labels.fontSize = 6
    bars.valueAxis.valueMin = 0
    bars.valueAxis.labels.fontSize = 7
    for index in range(len(chart.series)):
        bars.bars[index].fillColor = _SERIES_COLORS[index % len(_SERIES_COLORS)]
    drawing.add(bars)
    if len(chart.series) > 1:
        legend = Legend()
        legend.x, legend.y = 40, 7 * cm - 5
        legend.fontSize = 7
        legend.alignment = "right"
        legend.colorNamePairs = [
            (_SERIES_COLORS[i % len(_SERIES_COLORS)], s.name) for i, s in enumerate(chart.series)
        ]
        drawing.add(legend)
    return drawing


def render_pdf(report: Report) -> bytes:
    """Genera el PDF (A4 apaisado) de un reporte y devuelve sus bytes."""
    buffer = BytesIO()
    page = landscape(A4)
    document = SimpleDocTemplate(
        buffer,
        pagesize=page,
        leftMargin=1.5 * cm,
        rightMargin=1.5 * cm,
        topMargin=1.5 * cm,
        bottomMargin=1.5 * cm,
        title=report.title,
    )
    width = page[0] - 3 * cm
    styles = getSampleStyleSheet()
    cell_style = ParagraphStyle("cell", parent=styles["BodyText"], fontSize=7, leading=9)
    filters = ", ".join(f"{k}: {v}" for k, v in report.filters.items() if v is not None)
    story: list[Any] = [
        Paragraph(escape(report.title), styles["Title"]),
        Paragraph(
            escape(
                f"Generado el {report.generated_at:%Y-%m-%d %H:%M} UTC"
                + (f" · Filtros: {filters}" if filters else "")
            ),
            styles["Normal"],
        ),
        Spacer(1, 0.4 * cm),
    ]
    for table in report.tables:
        story.append(Paragraph(escape(table.title), styles["Heading3"]))
        story.append(_table_flowable(table, cell_style, width))
        story.append(Spacer(1, 0.5 * cm))
    if report.chart is not None:
        story.append(Paragraph(escape(report.chart.title), styles["Heading3"]))
        drawing = _chart_flowable(report.chart, width)
        if drawing is not None:
            story.append(drawing)
    document.build(story)
    return buffer.getvalue()
