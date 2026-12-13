"""Esquemas de los reportes: una estructura común de tablas y gráfico (RF25 a RF34)."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

ColumnType = Literal["text", "number", "percent", "date", "boolean"]


class ReportColumn(BaseModel):
    """Columna de una tabla; ``key`` es el nombre válido para ``sort_by``."""

    key: str
    label: str
    type: ColumnType = "text"


class ReportTable(BaseModel):
    """Tabla de resultados. Los porcentajes se expresan de 0 a 100."""

    name: str
    title: str
    columns: list[ReportColumn]
    rows: list[dict[str, Any]]


class ChartSeries(BaseModel):
    """Serie de un gráfico: un valor por etiqueta (``None`` si no hay datos)."""

    name: str
    values: list[float | None]


class ReportChart(BaseModel):
    """Datos listos para dibujar un gráfico de barras o de líneas."""

    kind: Literal["bar", "line"] = "bar"
    title: str
    labels: list[str]
    series: list[ChartSeries]


class Report(BaseModel):
    """Resultado de un reporte: filtros aplicados, tablas y, si procede, un gráfico."""

    title: str
    generated_at: datetime
    filters: dict[str, Any] = Field(default_factory=dict)
    tables: list[ReportTable]
    chart: ReportChart | None = None
