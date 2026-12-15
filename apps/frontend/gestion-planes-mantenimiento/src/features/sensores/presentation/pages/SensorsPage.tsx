import {
  Activity,
  ArrowUpRight,
  Database,
  Download,
  Gauge,
  Loader2,
  Radio,
  RefreshCw,
  Thermometer,
  TriangleAlert,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useAuthorization } from "#/features/auth";
import { useSystems } from "#/features/systems/presentation/hooks/useSystems";
import { Badge } from "#/shared/components/Badge";
import type { BadgeTone } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { SystemStatusBadge } from "#/shared/components/DomainBadge";
import { AreaChart } from "#/shared/components/charts/AreaChart";
import { Sparkline } from "#/shared/components/charts/Sparkline";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { Segmented } from "#/shared/components/Segmented";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { usePdfExport } from "#/shared/hooks/usePdfExport";
import { formatDate } from "#/shared/utils/formatDate";
import { formatNumber } from "#/shared/utils/formatNumber";
import { formatRelative } from "#/shared/utils/formatRelative";
import { formatTime } from "#/shared/utils/formatTime";
import type { SensorMetric } from "#/shared/types/domain";
import { SENSOR_METRIC_LABELS } from "#/shared/types/domain";
import {
  SENSOR_METRIC_UNITS,
  type SensorReadingStatus,
} from "../../domain/entities/sensorMetrics";
import type {
  LiveSensorSystem,
  LiveSensorReading,
  SensorRange,
  SensorSeries,
} from "../../domain/entities/sensorSeries";
import { useLiveSensors } from "../hooks/useLiveSensors";
import { useSensorAutoSimulation } from "../hooks/useSensorAutoSimulation";
import { useSensorSeries } from "../hooks/useSensorSeries";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensors.module.css";

export interface SensorsSearch {
  system: string;
  line: string;
  range: SensorRange;
  metric: SensorMetric;
}

interface SensorsPageProps {
  search: SensorsSearch;
  onSearchChange: (patch: Partial<SensorsSearch>) => void;
}

const metricIcons: Record<SensorMetric, typeof Thermometer> = {
  temperature: Thermometer,
  vibration: Activity,
  pressure: Gauge,
};

const metricColors: Record<SensorMetric, string> = {
  temperature: "var(--danger)",
  vibration: "var(--primary)",
  pressure: "var(--accent)",
};

const rangeLabels: Record<SensorRange, string> = {
  "1h": "Última hora",
  "6h": "Últimas 6 horas",
  "24h": "Últimas 24 horas",
  "7d": "Últimos 7 días",
  "30d": "Últimos 30 días",
};

const rangeOptions: SensorRange[] = ["1h", "6h", "24h", "7d", "30d"];

const statusMeta: Record<
  SensorReadingStatus,
  { label: string; tone: BadgeTone; rank: number }
> = {
  normal: { label: "Normal", tone: "success", rank: 0 },
  warning: { label: "Cerca del umbral", tone: "warning", rank: 1 },
  critical: { label: "Sobre umbral", tone: "danger", rank: 2 },
};

function average(values: number[]): number {
  return values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function aggregateStatus(system: LiveSensorSystem): SensorReadingStatus {
  const statuses = Object.values(system.metrics)
    .filter((reading): reading is LiveSensorReading => Boolean(reading))
    .map((reading) => reading.status);
  if (statuses.includes("critical")) return "critical";
  if (statuses.includes("warning")) return "warning";
  return "normal";
}

interface LiveChartPoint {
  timestamp: Date;
  filterKey: string;
  values: Partial<Record<SensorMetric, number>>;
}

const liveClockFormatter = new Intl.DateTimeFormat("es-CO", {
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
  hour12: false,
});

export function SensorsPage({ search, onSearchChange }: SensorsPageProps) {
  const navigate = useNavigate();
  const { user } = useAuthorization();
  useSensorAutoSimulation();
  const systemsQuery = useSystems();
  const { exportPdf, isExporting } = usePdfExport();
  const [liveSystemId, setLiveSystemId] = useState("");

  const allSystems = (systemsQuery.data ?? []).filter(
    (item) =>
      !user ||
      user.role === "admin" ||
      user.role === "boss" ||
      user.lineIds.includes(item.lineId),
  );
  const lineOptions = [
    ...new Map(
      allSystems.map((item) => [item.lineId, item.lineName]),
    ).entries(),
  ];
  const systemOptions = allSystems.filter(
    (item) => !search.line || item.lineId === search.line,
  );
  const effectiveLiveSystemId =
    systemOptions.find((item) => item.id === liveSystemId)?.id ??
    systemOptions.find((item) => item.id === search.system)?.id ??
    systemOptions[0]?.id ??
    "";
  const focusedSystem = allSystems.find(
    (item) => item.id === effectiveLiveSystemId,
  );

  const liveQuery = useLiveSensors({
    ...(effectiveLiveSystemId ? { systemId: effectiveLiveSystemId } : {}),
    ...(search.line ? { lineId: search.line } : {}),
  });
  const historyQuery = useSensorSeries({
    range: search.range,
    metric: search.metric,
    ...(search.system ? { systemId: search.system } : {}),
    ...(search.line ? { lineId: search.line } : {}),
  });

  const series = historyQuery.data ?? [];
  const liveRows = liveQuery.data?.systems ?? [];
  const focusedLiveSystem = liveRows.find(
    (item) => item.systemId === effectiveLiveSystemId,
  );
  const liveAlerts = liveRows.filter(
    (item) => aggregateStatus(item) !== "normal",
  ).length;
  const liveTimestamp = liveQuery.data?.timestamp
    ? formatRelative(liveQuery.data.timestamp)
    : "sin dato";
  const systemStatus = allSystems
    .filter((item) => !search.line || item.lineId === search.line)
    .filter((item) => !search.system || item.id === search.system)
    .sort(
      (a, b) =>
        (a.status === "operative" ? 1 : 0) - (b.status === "operative" ? 1 : 0),
    );

  const liveMetricValue = (metric: SensorMetric) =>
    focusedLiveSystem?.metrics[metric]?.value;
  const liveMetricUnit = (metric: SensorMetric) =>
    focusedLiveSystem?.metrics[metric]?.unit ?? SENSOR_METRIC_UNITS[metric];
  const liveMetricStatus = (metric: SensorMetric) =>
    focusedLiveSystem?.metrics[metric]?.status;

  const [liveHistory, setLiveHistory] = useState<LiveChartPoint[]>([]);
  const liveFilterKey = `${search.line}|${effectiveLiveSystemId}`;

  useEffect(() => {
    const snapshot = liveQuery.data;
    if (!snapshot) return;
    const system =
      snapshot.systems.find(
        (item) => item.systemId === effectiveLiveSystemId,
      ) ?? snapshot.systems[0];
    if (!system) return;
    const values: Partial<Record<SensorMetric, number>> = {};
    for (const metric of [
      "temperature",
      "vibration",
      "pressure",
    ] as SensorMetric[]) {
      const reading = system.metrics[metric];
      if (reading) values[metric] = reading.value;
    }
    if (Object.keys(values).length === 0) return;

    setLiveHistory((previous) => {
      const last = previous.at(-1);
      if (last?.filterKey !== liveFilterKey) {
        return [
          {
            timestamp: snapshot.timestamp,
            filterKey: liveFilterKey,
            values,
          },
        ];
      }
      if (last?.timestamp.getTime() === snapshot.timestamp.getTime()) {
        return previous;
      }
      return [
        ...previous,
        {
          timestamp: snapshot.timestamp,
          filterKey: liveFilterKey,
          values,
        },
      ].slice(-60);
    });
  }, [liveQuery.data, liveFilterKey, effectiveLiveSystemId]);

  const liveChartData = (metric: SensorMetric) =>
    liveHistory.flatMap((point) => {
      const value = point.values[metric];
      return value === undefined
        ? []
        : [
            {
              label: liveClockFormatter.format(point.timestamp),
              value,
            },
          ];
    });

  const currentMetricSeries = series.filter(
    (item) => item.metric === search.metric,
  );
  const unit =
    currentMetricSeries[0]?.unit ??
    liveRows.find((item) => item.metrics[search.metric])?.metrics[search.metric]
      ?.unit ??
    SENSOR_METRIC_UNITS[search.metric];

  const chartData = useMemo(() => {
    if (series.length === 0) return [];
    const grouped = new Map<
      number,
      { sum: number; count: number; date: Date }
    >();
    for (const item of series) {
      for (const point of item.points) {
        const key = point.timestamp.getTime();
        const current = grouped.get(key);
        if (current) {
          current.sum += point.value;
          current.count += 1;
        } else {
          grouped.set(key, {
            sum: point.value,
            count: 1,
            date: point.timestamp,
          });
        }
      }
    }
    return [...grouped.values()]
      .sort((a, b) => a.date.getTime() - b.date.getTime())
      .map((entry) => ({
        label:
          search.range === "7d" || search.range === "30d"
            ? formatDate(entry.date)
            : formatTime(entry.date),
        value: Number((entry.sum / entry.count).toFixed(2)),
      }));
  }, [series, search.range]);

  const historyColumns: Column<SensorSeries>[] = [
    {
      key: "system",
      header: "Sistema",
      accessor: (item) => item.systemName,
      sortable: true,
      render: (item) => (
        <div className={styles.systemCell}>
          <strong>{item.systemName}</strong>
          <small>
            {item.systemCode ?? "Sin código"} · {item.lineName}
          </small>
        </div>
      ),
    },
    {
      key: "latest",
      header: `Última lectura (${unit})`,
      accessor: (item) => item.points.at(-1)?.value ?? 0,
      sortable: true,
      align: "right",
      render: (item) => {
        const value = item.points.at(-1)?.value ?? 0;
        return (
          <span className={styles.valueCell}>
            {formatNumber(value, 2)} {item.unit}
          </span>
        );
      },
    },
    {
      key: "average",
      header: `Promedio (${unit})`,
      accessor: (item) => average(item.points.map((point) => point.value)),
      sortable: true,
      align: "right",
      render: (item) =>
        formatNumber(average(item.points.map((point) => point.value)), 2),
    },
    {
      key: "max",
      header: `Máximo (${unit})`,
      accessor: (item) =>
        item.points.length > 0
          ? Math.max(...item.points.map((point) => point.value))
          : 0,
      sortable: true,
      align: "right",
      render: (item) =>
        formatNumber(
          item.points.length > 0
            ? Math.max(...item.points.map((point) => point.value))
            : 0,
          2,
        ),
    },
    {
      key: "threshold",
      header: `Umbral (${unit})`,
      accessor: (item) => item.threshold,
      sortable: true,
      align: "right",
      render: (item) => formatNumber(item.threshold, 2),
    },
    {
      key: "state",
      header: "Estado",
      accessor: (item) =>
        (item.points.at(-1)?.value ?? 0) > item.threshold ? "sobre" : "normal",
      sortable: true,
      render: (item) => {
        const over = (item.points.at(-1)?.value ?? 0) > item.threshold;
        return (
          <Badge tone={over ? "danger" : "success"} dot>
            {over ? "Sobre umbral" : "Normal"}
          </Badge>
        );
      },
    },
  ];

  const chartTitle = search.system
    ? (currentMetricSeries[0]?.systemName ?? focusedSystem?.name ?? "Sistema")
    : search.line
      ? (lineOptions.find(([id]) => id === search.line)?.[1] ?? "Línea")
      : "Todas las líneas";

  const liveScopeLabel = focusedSystem
    ? `${focusedSystem.name} · ${focusedSystem.code ?? "Sin código"}`
    : "Selecciona un sistema para monitorear";

  const updatedLabel = liveQuery.isFetching
    ? "Sincronizando…"
    : liveQuery.isError
      ? "Sin conexión en vivo"
      : `En vivo · ${liveTimestamp}`;

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title={`Sensores · ${SENSOR_METRIC_LABELS[search.metric]}`}
        subtitle={`${chartTitle} · ${rangeLabels[search.range]} · ${unit}`}
        filters={[
          search.line
            ? `Línea: ${lineOptions.find(([id]) => id === search.line)?.[1] ?? search.line}`
            : "",
          search.system
            ? `Sistema: ${systemOptions.find((item) => item.id === search.system)?.name ?? search.system}`
            : "",
        ].filter(Boolean)}
      />
      <PageHeader
        eyebrow="Telemetría de planta"
        title="Sensores en vivo, tendencias y estado operativo"
        description="Monitorea temperatura, vibración y presión cada segundo. Consulta el histórico por horas o días y compara el comportamiento de tus sistemas."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Database size={16} aria-hidden="true" />}
              onClick={() => void navigate({ to: "/sensors/readings" })}
              data-print-hide
            >
              Lecturas y estado
            </Button>
            <Button
              variant="ghost"
              icon={
                <RefreshCw
                  size={15}
                  aria-hidden="true"
                  className={
                    liveQuery.isFetching || historyQuery.isFetching
                      ? "spin"
                      : undefined
                  }
                />
              }
              onClick={() => {
                void liveQuery.refetch();
                void historyQuery.refetch();
              }}
              data-print-hide
            >
              Actualizar
            </Button>
            <Button
              variant="secondary"
              icon={<Download size={16} aria-hidden="true" />}
              onClick={exportPdf}
              disabled={isExporting}
              data-print-hide
            >
              Exportar PDF
            </Button>
          </>
        }
      />

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por línea"
            value={search.line}
            onChange={(event) =>
              onSearchChange({ line: event.target.value, system: "" })
            }
          >
            <option value="">Todas las líneas</option>
            {lineOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar histórico por sistema"
            value={search.system}
            onChange={(event) => onSearchChange({ system: event.target.value })}
          >
            <option value="">Todos los sistemas (histórico)</option>
            {systemOptions.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Ventana histórica"
            value={search.range}
            onChange={(event) =>
              onSearchChange({
                range: event.target.value as SensorRange,
              })
            }
          >
            {rangeOptions.map((range) => (
              <option key={range} value={range}>
                {rangeLabels[range]}
              </option>
            ))}
          </select>
        </div>
        <div className={sharedStyles.toolbarGroup}>
          <Segmented
            value={search.metric}
            label="Métrica del histórico"
            onChange={(metric) => onSearchChange({ metric })}
            options={[
              {
                value: "temperature",
                label: "Temperatura",
                icon: <Thermometer size={14} />,
              },
              {
                value: "vibration",
                label: "Vibración",
                icon: <Activity size={14} />,
              },
              {
                value: "pressure",
                label: "Presión",
                icon: <Gauge size={14} />,
              },
            ]}
          />
        </div>
      </div>

      <div className={styles.kpiRow}>
        {(["temperature", "vibration", "pressure"] as SensorMetric[]).map(
          (metric) => {
            const Icon = metricIcons[metric];
            const value = liveMetricValue(metric);
            const metricUnit = liveMetricUnit(metric);
            const status = liveMetricStatus(metric);
            return (
              <div className={styles.kpi} key={metric}>
                <span className={styles.kpiIcon}>
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div>
                  <span>
                    {SENSOR_METRIC_LABELS[metric]}
                    {focusedSystem ? ` · ${focusedSystem.name}` : ""}
                  </span>
                  <strong>
                    {value === undefined ? "—" : formatNumber(value, 2)}{" "}
                    <small>{metricUnit}</small>
                  </strong>
                  {status ? (
                    <span
                      className={styles.kpiStatus}
                      data-tone={statusMeta[status].tone}
                    >
                      {statusMeta[status].label}
                    </span>
                  ) : null}
                </div>
              </div>
            );
          },
        )}
        <div className={styles.kpi}>
          <span className={`${styles.kpiIcon} ${styles.kpiWarning}`}>
            <TriangleAlert size={18} aria-hidden="true" />
          </span>
          <div>
            <span>Sistemas con alerta</span>
            <strong>
              {liveAlerts} <small>de {liveRows.length}</small>
            </strong>
            <span className={styles.kpiLiveNote}>
              {liveQuery.isError ? "Reconectando…" : updatedLabel}
            </span>
          </div>
        </div>
      </div>

      <section className={sharedStyles.panel}>
        <div className={sharedStyles.panelHeader}>
          <div>
            <h2 className={sharedStyles.panelTitle}>Monitoreo en vivo</h2>
            <p className={sharedStyles.panelSubtitle}>
              Temperatura, vibración y presión actualizadas cada segundo. La
              gráfica conserva los últimos 60 registros.
            </p>
          </div>
          <div className={styles.liveHeaderActions}>
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label="Sistema para monitoreo en vivo"
              value={effectiveLiveSystemId}
              onChange={(event) => setLiveSystemId(event.target.value)}
            >
              {systemOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
            <Badge tone={liveQuery.isError ? "danger" : "success"} dot>
              <Radio size={12} aria-hidden="true" /> {updatedLabel}
            </Badge>
          </div>
        </div>
        <div className={sharedStyles.panelBody}>
          {liveQuery.isPending ? (
            <LoadingState label="Conectando con los sensores en vivo…" />
          ) : null}
          {liveQuery.isError ? (
            <ErrorState
              message="No fue posible obtener las lecturas en vivo. Se reintentará automáticamente."
              onRetry={() => void liveQuery.refetch()}
            />
          ) : null}
          {liveQuery.isSuccess ? (
            <div className={styles.liveGrid}>
              {(["temperature", "vibration", "pressure"] as SensorMetric[]).map(
                (metric) => {
                  const Icon = metricIcons[metric];
                  const value = liveMetricValue(metric);
                  const metricUnit = liveMetricUnit(metric);
                  const status = liveMetricStatus(metric);
                  return (
                    <section className={styles.liveChartCard} key={metric}>
                      <div className={styles.liveChartHeader}>
                        <span className={styles.liveChartTitle}>
                          <Icon size={16} aria-hidden="true" />
                          {SENSOR_METRIC_LABELS[metric]}
                        </span>
                        {status ? (
                          <Badge tone={statusMeta[status].tone} dot>
                            {statusMeta[status].label}
                          </Badge>
                        ) : null}
                      </div>
                      <strong className={styles.liveChartValue}>
                        {value === undefined ? "—" : formatNumber(value, 2)}{" "}
                        <small>{metricUnit}</small>
                      </strong>
                      <p className={styles.liveChartScope}>
                        {liveScopeLabel} · últimos 60 registros
                      </p>
                      <AreaChart
                        data={liveChartData(metric)}
                        ariaLabel={`Serie en vivo de ${SENSOR_METRIC_LABELS[metric].toLowerCase()} de ${liveScopeLabel}`}
                        suffix={metricUnit === "°C" ? "°" : ""}
                        color={metricColors[metric]}
                        height={180}
                      />
                    </section>
                  );
                },
              )}
            </div>
          ) : null}
        </div>
      </section>

      {historyQuery.isPending ? (
        <LoadingState label="Cargando histórico de sensores…" />
      ) : null}
      {historyQuery.isError ? (
        <ErrorState
          message="No fue posible recuperar el histórico. La ventana de consulta puede estar fuera del límite del servicio."
          onRetry={() => void historyQuery.refetch()}
        />
      ) : null}

      {historyQuery.isSuccess ? (
        <>
          <div className={styles.sensorGrid}>
            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    {SENSOR_METRIC_LABELS[search.metric]} · {chartTitle}
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    {rangeLabels[search.range]} · promedio agregado. Unidad:{" "}
                    {unit}.
                  </p>
                </div>
                {historyQuery.isFetching ? (
                  <Loader2
                    size={15}
                    className="spin"
                    aria-label="Actualizando histórico"
                  />
                ) : (
                  <Badge tone="neutral">{rangeLabels[search.range]}</Badge>
                )}
              </div>
              <div className={sharedStyles.panelBody}>
                <AreaChart
                  data={chartData}
                  ariaLabel={`Serie histórica de ${SENSOR_METRIC_LABELS[search.metric].toLowerCase()} de ${chartTitle}`}
                  suffix={unit === "°C" ? "°" : ""}
                  color={metricColors[search.metric]}
                  height={300}
                />
              </div>
            </section>

            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>Estado operativo</h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Frescura y tendencia reciente por sistema.
                  </p>
                </div>
                <Link
                  to="/systems"
                  className={styles.panelLink}
                  data-print-hide
                >
                  Ver sistemas <ArrowUpRight size={13} aria-hidden="true" />
                </Link>
              </div>
              <div className={sharedStyles.panelBody}>
                <ul className={styles.statusList}>
                  {systemStatus.slice(0, 6).map((item) => {
                    const systemSeries = currentMetricSeries.find(
                      (seriesItem) => seriesItem.systemId === item.id,
                    );
                    return (
                      <li key={item.id}>
                        <div className={styles.statusInfo}>
                          <strong>{item.name}</strong>
                          <small>
                            {item.lineName} ·{" "}
                            {formatRelative(item.statusUpdatedAt)}
                          </small>
                        </div>
                        {systemSeries ? (
                          <Sparkline
                            values={systemSeries.points
                              .slice(-14)
                              .map((point) => point.value)}
                            label={`Tendencia reciente de ${item.name}`}
                            color={metricColors[search.metric]}
                          />
                        ) : null}
                        <SystemStatusBadge status={item.status} />
                      </li>
                    );
                  })}
                  {systemStatus.length === 0 ? (
                    <li className={styles.emptyStatus}>
                      No hay sistemas para los filtros.
                    </li>
                  ) : null}
                </ul>
              </div>
            </section>
          </div>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Resumen histórico por sistema
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Última lectura, promedio, máximo y umbral de la ventana.
                  Ordena por columna.
                </p>
              </div>
              <Badge tone="neutral">{series.length} series</Badge>
            </div>
            <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
              <DataTable
                rows={series}
                columns={historyColumns}
                getRowId={(item) => item.id}
                caption={`Resumen histórico de ${SENSOR_METRIC_LABELS[search.metric]}`}
                initialSort={{ key: "latest", direction: "desc" }}
                emptyMessage="No hay lecturas para la ventana seleccionada."
              />
            </div>
          </section>
        </>
      ) : null}

      <Note>
        Las lecturas en vivo se actualizan cada segundo y se alimentan
        automáticamente mientras la vista está abierta con un usuario técnico o
        administrador. El histórico se calcula con las lecturas registradas en la
        ventana elegida. Unidades, frecuencia de muestreo, retención y umbrales
        oficiales deben confirmarse con el servicio de sensores.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
