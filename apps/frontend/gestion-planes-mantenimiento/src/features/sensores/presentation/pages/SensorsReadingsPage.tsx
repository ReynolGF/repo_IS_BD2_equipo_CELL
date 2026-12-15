import { useEffect, useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  ArrowLeft,
  Database,
  Gauge,
  Plus,
  Radio,
  RefreshCw,
  Thermometer,
  Trash2,
  Upload,
} from "lucide-react";
import { useAuthorization } from "#/features/auth";
import { useLines } from "#/features/lines/presentation/hooks/useLines";
import { useSystems } from "#/features/systems/presentation/hooks/useSystems";
import { useToastStore } from "#/app/ToastStore";
import { Badge } from "#/shared/components/Badge";
import type { BadgeTone } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from "#/shared/components/States";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatNumber } from "#/shared/utils/formatNumber";
import type {
  IngestReadingInput,
  RawSensorType,
  RawSystemStatus,
  ReadingGranularity,
  ReadingStatsRow,
  RejectedReading,
  SystemReading,
} from "../../domain/entities/sensorReading";
import {
  RAW_SENSOR_LABELS,
  RAW_SENSOR_TYPES,
  RAW_SENSOR_UNITS,
  RAW_SYSTEM_STATUSES,
  RAW_SYSTEM_STATUS_LABELS,
} from "../../domain/entities/sensorReading";
import {
  useLineReadingStats,
  useSystemReadingStats,
} from "../hooks/useReadingStats";
import { useSystemReadings } from "../hooks/useSystemReadings";
import {
  useLineSystemStatus,
  useSystemStatus,
  useUpdateSystemStatus,
} from "../hooks/useSystemStatus";
import { useIngestReadings } from "../hooks/useIngestReadings";
import { useRejectedReadings } from "../hooks/useRejectedReadings";
import { useSensorAutoSimulation } from "../hooks/useSensorAutoSimulation";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

const STATUS_TONES: Record<RawSystemStatus, BadgeTone> = {
  operational: "success",
  under_maintenance: "warning",
  faulty: "danger",
  stopped: "neutral",
};

const DRAFT_DEFAULTS: Record<RawSensorType, string> = {
  temperature: "55",
  vibration: "2.5",
  pressure: "550",
};

const GRANULARITY_LABELS: Record<ReadingGranularity, string> = {
  none: "Sin agrupar",
  hour: "Por hora",
  day: "Por día",
};

function localDateTimeInput(date = new Date()): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function metricIcon(type: RawSensorType) {
  if (type === "temperature") return Thermometer;
  if (type === "vibration") return Activity;
  return Gauge;
}

export function SensorsReadingsPage() {
  const { user } = useAuthorization();
  useSensorAutoSimulation();
  const pushToast = useToastStore((state) => state.push);
  const linesQuery = useLines();
  const systemsQuery = useSystems();
  const canManage = user?.role === "technician" || user?.role === "admin";
  const canRead = canManage || user?.role === "boss";

  const lines = linesQuery.data ?? [];
  const systems = systemsQuery.data ?? [];
  const [lineId, setLineId] = useState("");
  const [systemId, setSystemId] = useState("");
  const [sensorType, setSensorType] = useState<"" | RawSensorType>("");
  const [granularity, setGranularity] = useState<ReadingGranularity>("none");
  const [limit, setLimit] = useState(50);
  const [offset, setOffset] = useState(0);
  const [live, setLive] = useState(true);
  const [statusDraft, setStatusDraft] =
    useState<RawSystemStatus>("operational");
  const [draftType, setDraftType] = useState<RawSensorType>("temperature");
  const [draftMeasuredAt, setDraftMeasuredAt] = useState(localDateTimeInput());
  const [draftValue, setDraftValue] = useState(DRAFT_DEFAULTS.temperature);
  const [batch, setBatch] = useState<IngestReadingInput[]>([]);

  useEffect(() => {
    if (!lineId && lines[0]) setLineId(lines[0].id);
  }, [lines, lineId]);

  const lineSystems = useMemo(
    () => systems.filter((item) => item.lineId === lineId),
    [systems, lineId],
  );

  useEffect(() => {
    if (systemId && lineSystems.some((item) => item.id === systemId)) {
      return;
    }
    setSystemId(lineSystems[0]?.id ?? "");
  }, [lineSystems, systemId]);

  useEffect(() => {
    setOffset(0);
  }, [systemId, sensorType, limit]);

  const selectedSystem = systems.find((item) => item.id === systemId);

  const tableQueryPayload = useMemo(
    () => ({
      ...(sensorType ? { sensorType } : {}),
      limit,
      offset,
    }),
    [sensorType, limit, offset],
  );
  const liveQueryPayload = useMemo(() => ({ limit: 30 }), []);
  const readingsQuery = useSystemReadings(systemId, tableQueryPayload, {
    enabled: canRead && Boolean(systemId),
    live: live && canRead && offset === 0,
  });
  const liveReadingsQuery = useSystemReadings(
    systemId,
    liveQueryPayload,
    {
      enabled: canRead && Boolean(systemId),
      live: live && canRead,
    },
  );
  const rejectedQuery = useRejectedReadings(systemId, {
    enabled: canManage && Boolean(systemId),
    limit: 20,
    offset: 0,
  });

  const statsQuery = useMemo(
    () => ({
      ...(sensorType ? { sensorType } : {}),
      granularity,
    }),
    [sensorType, granularity],
  );
  const systemStatsQuery = useSystemReadingStats(
    systemId,
    statsQuery,
    canRead && Boolean(systemId),
  );
  const lineStatsQuery = useLineReadingStats(
    lineId,
    statsQuery,
    canRead && Boolean(lineId),
  );
  const statusQuery = useSystemStatus(systemId, Boolean(systemId));
  const lineStatusQuery = useLineSystemStatus(lineId, Boolean(lineId));
  const updateStatus = useUpdateSystemStatus();
  const ingest = useIngestReadings();

  useEffect(() => {
    if (statusQuery.data) {
      setStatusDraft(statusQuery.data.operationalStatus);
    }
  }, [statusQuery.data]);

  const latestByType = useMemo(() => {
    const map = new Map<RawSensorType, SystemReading>();
    for (const reading of liveReadingsQuery.data?.items ?? []) {
      if (!map.has(reading.sensorType)) map.set(reading.sensorType, reading);
    }
    return map;
  }, [liveReadingsQuery.data]);

  const systemName = (id: string) =>
    systems.find((item) => item.id === id)?.name ?? id;

  const readingColumns: Column<SystemReading>[] = [
    {
      key: "measuredAt",
      header: "Medida",
      accessor: (row) => row.measuredAt,
      sortable: true,
      render: (row) => formatDateTime(row.measuredAt),
    },
    {
      key: "sensorType",
      header: "Sensor",
      accessor: (row) => row.sensorType,
      sortable: true,
      render: (row) => (
        <Badge tone="info">{RAW_SENSOR_LABELS[row.sensorType]}</Badge>
      ),
    },
    {
      key: "value",
      header: "Valor",
      accessor: (row) => row.value,
      sortable: true,
      align: "right",
      render: (row) => (
        <strong className={styles.readingValue}>
          {formatNumber(row.value, 2)} {RAW_SENSOR_UNITS[row.sensorType]}
        </strong>
      ),
    },
  ];

  const rejectedColumns: Column<RejectedReading>[] = [
    {
      key: "receivedAt",
      header: "Recibida",
      accessor: (row) => row.receivedAt,
      sortable: true,
      render: (row) => formatDateTime(row.receivedAt),
    },
    {
      key: "reason",
      header: "Motivo de rechazo",
      accessor: (row) => row.reason,
      render: (row) => (
        <span className={styles.rejectReason}>{row.reason}</span>
      ),
    },
    {
      key: "raw",
      header: "Contenido original",
      accessor: (row) => row.raw,
      render: (row) => <code className={styles.rawCode}>{row.raw}</code>,
    },
  ];

  const statsColumns: Column<ReadingStatsRow>[] = [
    {
      key: "system",
      header: "Sistema",
      accessor: (row) => systemName(row.idSystem),
      sortable: true,
      render: (row) => (
        <div className={styles.statSystem}>
          <strong>{systemName(row.idSystem)}</strong>
          <small>{row.idSystem}</small>
        </div>
      ),
    },
    {
      key: "sensor",
      header: "Sensor",
      accessor: (row) => row.sensorType,
      sortable: true,
      render: (row) => (
        <Badge tone="info">{RAW_SENSOR_LABELS[row.sensorType]}</Badge>
      ),
    },
    {
      key: "period",
      header: "Período",
      accessor: (row) => row.periodStart ?? new Date(0),
      sortable: true,
      render: (row) =>
        row.periodStart ? formatDateTime(row.periodStart) : "Todo el período",
    },
    {
      key: "count",
      header: "Lecturas",
      accessor: (row) => row.count,
      sortable: true,
      align: "right",
    },
    {
      key: "min",
      header: "Mín.",
      accessor: (row) => row.min,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.min, 2),
    },
    {
      key: "max",
      header: "Máx.",
      accessor: (row) => row.max,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.max, 2),
    },
    {
      key: "avg",
      header: "Promedio",
      accessor: (row) => row.avg,
      sortable: true,
      align: "right",
      render: (row) => formatNumber(row.avg, 2),
    },
  ];

  const handleUpdateStatus = async () => {
    if (!systemId) return;
    try {
      const updated = await updateStatus.mutateAsync({
        systemId,
        status: statusDraft,
      });
      pushToast({
        tone: "success",
        title: "Estado operativo actualizado",
        description: `${selectedSystem?.name ?? "El sistema"} quedó en «${RAW_SYSTEM_STATUS_LABELS[updated.operationalStatus]}».`,
      });
    } catch (caught) {
      pushToast({
        tone: "error",
        title: "No se pudo actualizar el estado",
        description: getErrorMessage(caught),
      });
    }
  };

  const handleAddToBatch = () => {
    const numeric = Number(draftValue);
    const date = new Date(draftMeasuredAt);
    if (!Number.isFinite(numeric) || Number.isNaN(date.getTime())) {
      pushToast({
        tone: "error",
        title: "Lectura inválida",
        description: "Revisa el valor numérico y la fecha de medición.",
      });
      return;
    }
    setBatch((current) => [
      ...current,
      {
        sensor_type: draftType,
        measured_at: date.toISOString(),
        value: numeric,
      },
    ]);
    setDraftMeasuredAt(localDateTimeInput());
  };

  const handleIngest = async () => {
    if (!systemId || batch.length === 0) return;
    try {
      const result = await ingest.mutateAsync({
        systemId,
        readings: batch,
      });
      pushToast({
        tone: "success",
        title: "Lote enviado",
        description: `Aceptadas: ${result.accepted} · duplicadas: ${result.duplicates} · rechazadas: ${result.rejected}.`,
      });
      setBatch([]);
    } catch (caught) {
      pushToast({
        tone: "error",
        title: "No se pudo enviar el lote",
        description: getErrorMessage(caught),
      });
    }
  };

  const readingsPage = readingsQuery.data;
  const liveTimestamp = liveReadingsQuery.dataUpdatedAt
    ? formatDateTime(new Date(liveReadingsQuery.dataUpdatedAt))
    : "—";

  return (
    <div className={sharedStyles.page}>
      <Link
        to="/sensors"
        search={{
          system: systemId,
          line: lineId,
          range: "24h",
          metric: "vibration",
        }}
        className={styles.backLink}
        data-print-hide
      >
        <ArrowLeft size={15} aria-hidden="true" /> Volver a sensores
      </Link>

      <PrintHeader
        title="Lecturas y estado de sensores"
        subtitle="Lecturas crudas, estadísticas y estado operativo"
      />

      <PageHeader
        eyebrow="Telemetría · Lecturas compatibles"
        title="Lecturas y estado de sensores"
        description="Consulta lecturas crudas, rechazadas y estadísticas por sistema o línea; actualiza el estado operativo y envía lotes de prueba compatibles con la API."
        actions={
          <Button
            variant="secondary"
            icon={<RefreshCw size={16} aria-hidden="true" />}
            onClick={() => {
              void readingsQuery.refetch();
              void liveReadingsQuery.refetch();
              void rejectedQuery.refetch();
              void systemStatsQuery.refetch();
              void lineStatsQuery.refetch();
              void statusQuery.refetch();
              void lineStatusQuery.refetch();
            }}
            data-print-hide
          >
            Actualizar
          </Button>
        }
      />

      <div className={sharedStyles.toolbar} data-print-hide>
        <div className={sharedStyles.toolbarGroup}>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Seleccionar línea"
            value={lineId}
            onChange={(event) => setLineId(event.target.value)}
          >
            {lines.map((line) => (
              <option key={line.id} value={line.id}>
                {line.name}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto", minWidth: 210 }}
            aria-label="Seleccionar sistema"
            value={systemId}
            onChange={(event) => setSystemId(event.target.value)}
          >
            {lineSystems.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
                {item.code ? ` · ${item.code}` : ""}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por tipo de sensor"
            value={sensorType}
            onChange={(event) =>
              setSensorType(event.target.value as "" | RawSensorType)
            }
          >
            <option value="">Todos los sensores</option>
            {RAW_SENSOR_TYPES.map((type) => (
              <option key={type} value={type}>
                {RAW_SENSOR_LABELS[type]}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Agrupación de estadísticas"
            value={granularity}
            onChange={(event) =>
              setGranularity(event.target.value as ReadingGranularity)
            }
          >
            {(Object.keys(GRANULARITY_LABELS) as ReadingGranularity[]).map(
              (value) => (
                <option key={value} value={value}>
                  {GRANULARITY_LABELS[value]}
                </option>
              ),
            )}
          </select>
          {canRead ? (
            <label className={styles.liveToggle}>
              <input
                type="checkbox"
                checked={live}
                onChange={(event) => setLive(event.target.checked)}
              />
              Tiempo real (1 s)
            </label>
          ) : null}
        </div>
        <span className={styles.filterSummary}>
          {selectedSystem
            ? `${selectedSystem.name}${selectedSystem.code ? ` · ${selectedSystem.code}` : ""} · ${selectedSystem.lineName}`
            : "Selecciona un sistema"}
        </span>
      </div>

      {!canRead ? (
        <Note>
          Tu rol puede consultar el estado operativo de los sistemas, pero no
          las lecturas crudas ni las estadísticas.
        </Note>
      ) : null}

      <div className={styles.sectionStack}>
        {canRead ? (
          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Últimas lecturas recibidas
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Se actualizan automáticamente cada segundo cuando «Tiempo
                  real» está activo. Última respuesta: {liveTimestamp}.
                </p>
              </div>
              <Badge tone={live ? "success" : "neutral"} dot>
                {live ? "En vivo" : "Pausado"}
              </Badge>
            </div>
            <div className={sharedStyles.panelBody}>
              {liveReadingsQuery.isPending ? (
                <LoadingState label="Cargando lecturas recientes…" />
              ) : liveReadingsQuery.isError ? (
                <ErrorState
                  message="No fue posible cargar las lecturas recientes."
                  onRetry={() => void liveReadingsQuery.refetch()}
                />
              ) : (
                <div className={styles.liveGrid}>
                  {RAW_SENSOR_TYPES.map((type) => {
                    const reading = latestByType.get(type);
                    const Icon = metricIcon(type);
                    return (
                      <article className={styles.liveCard} key={type}>
                        <div className={styles.liveCardHead}>
                          <span className={styles.liveIcon}>
                            <Icon size={16} aria-hidden="true" />
                          </span>
                          <span>{RAW_SENSOR_LABELS[type]}</span>
                          <Radio size={13} aria-hidden="true" />
                        </div>
                        <strong className={styles.liveValue}>
                          {reading
                            ? formatNumber(reading.value, 2)
                            : "Sin dato"}
                          {reading ? (
                            <small>{RAW_SENSOR_UNITS[type]}</small>
                          ) : null}
                        </strong>
                        <span className={styles.liveMeta}>
                          {reading
                            ? `Medida: ${formatDateTime(reading.measuredAt)}`
                            : "Aún no hay lecturas registradas para esta métrica."}
                        </span>
                      </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>
        ) : null}

        <div className={styles.twoColumns}>
          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>Estado operativo</h2>
                <p className={sharedStyles.panelSubtitle}>
                  Estado actual del sistema seleccionado.
                </p>
              </div>
              <Database size={17} aria-hidden="true" />
            </div>
            <div className={sharedStyles.panelBody}>
              {statusQuery.isPending ? (
                <LoadingState label="Consultando estado…" />
              ) : statusQuery.isError ? (
                <ErrorState
                  message="No fue posible consultar el estado del sistema."
                  onRetry={() => void statusQuery.refetch()}
                />
              ) : statusQuery.data ? (
                <div className={styles.statusDetail}>
                  <div>
                    <span className={styles.statusLabel}>Sistema</span>
                    <strong>{selectedSystem?.name ?? statusQuery.data.idSystem}</strong>
                    <small>
                      {selectedSystem?.code ?? "Sin código"} ·{" "}
                      {selectedSystem?.lineName ?? "Sin línea"}
                    </small>
                  </div>
                  <div>
                    <span className={styles.statusLabel}>Estado actual</span>
                    <Badge
                      tone={STATUS_TONES[statusQuery.data.operationalStatus]}
                      dot
                    >
                      {
                        RAW_SYSTEM_STATUS_LABELS[
                          statusQuery.data.operationalStatus
                        ]
                      }
                    </Badge>
                    <small>
                      Actualizado {formatDateTime(statusQuery.data.statusDate)}{" "}
                      · origen {statusQuery.data.source}
                    </small>
                  </div>
                  {canManage ? (
                    <div className={styles.statusForm}>
                      <select
                        className="select"
                        aria-label="Nuevo estado operativo"
                        value={statusDraft}
                        onChange={(event) =>
                          setStatusDraft(
                            event.target.value as RawSystemStatus,
                          )
                        }
                      >
                        {RAW_SYSTEM_STATUSES.map((status) => (
                          <option key={status} value={status}>
                            {RAW_SYSTEM_STATUS_LABELS[status]}
                          </option>
                        ))}
                      </select>
                      <Button
                        variant="subtle"
                        size="small"
                        disabled={
                          updateStatus.isPending ||
                          statusDraft === statusQuery.data.operationalStatus
                        }
                        onClick={() => void handleUpdateStatus()}
                      >
                        {updateStatus.isPending
                          ? "Actualizando…"
                          : "Cambiar estado"}
                      </Button>
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </section>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Estado de sistemas de la línea
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Consulta compatible por línea; selecciona un sistema para
                  cambiar el detalle.
                </p>
              </div>
              <Badge tone="neutral">
                {lineStatusQuery.data?.length ?? 0} sistemas
              </Badge>
            </div>
            <div className={sharedStyles.panelBody}>
              {lineStatusQuery.isPending ? (
                <LoadingState label="Cargando estado de la línea…" />
              ) : lineStatusQuery.isError ? (
                <ErrorState
                  message="No fue posible cargar el estado de los sistemas."
                  onRetry={() => void lineStatusQuery.refetch()}
                />
              ) : (
                <ul className={styles.statusList}>
                  {(lineStatusQuery.data ?? []).map((item) => {
                    const systemItem = systems.find(
                      (system) => system.id === item.idSystem,
                    );
                    return (
                      <li key={item.idSystem}>
                        <button
                          type="button"
                          className={[
                            styles.statusButton,
                            item.idSystem === systemId
                              ? styles.statusButtonActive
                              : undefined,
                          ]
                            .filter(Boolean)
                            .join(" ")}
                          onClick={() => setSystemId(item.idSystem)}
                        >
                          <span>
                            <strong>
                              {systemItem?.name ?? item.idSystem}
                            </strong>
                            <small>
                              {systemItem?.code ?? "Sin código"}
                            </small>
                          </span>
                          <Badge tone={STATUS_TONES[item.operationalStatus]} dot>
                            {RAW_SYSTEM_STATUS_LABELS[item.operationalStatus]}
                          </Badge>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </section>
        </div>

        {canRead ? (
          <>
            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    Lecturas crudas del sistema
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Últimas lecturas almacenadas para{" "}
                    {selectedSystem?.name ?? "el sistema"}.
                  </p>
                </div>
                <div className={styles.panelActions}>
                  <select
                    className="select"
                    style={{ width: "auto" }}
                    aria-label="Lecturas por página"
                    value={limit}
                    onChange={(event) => setLimit(Number(event.target.value))}
                  >
                    {[20, 50, 100].map((value) => (
                      <option key={value} value={value}>
                        {value} por página
                      </option>
                    ))}
                  </select>
                  <Badge tone="neutral">
                    {readingsPage?.total ?? 0} lecturas
                  </Badge>
                </div>
              </div>
              <div
                className={sharedStyles.panelBody}
                style={{ paddingTop: 12 }}
              >
                {readingsQuery.isPending ? (
                  <LoadingState label="Cargando lecturas crudas…" />
                ) : readingsQuery.isError ? (
                  <ErrorState
                    message="No fue posible cargar las lecturas crudas."
                    onRetry={() => void readingsQuery.refetch()}
                  />
                ) : readingsPage && readingsPage.items.length > 0 ? (
                  <>
                    <DataTable
                      rows={readingsPage.items}
                      columns={readingColumns}
                      getRowId={(row) =>
                        `${row.sensorType}-${row.measuredAt.toISOString()}`
                      }
                      caption={`Lecturas crudas de ${selectedSystem?.name ?? "sistema"}`}
                      initialSort={{ key: "measuredAt", direction: "desc" }}
                      emptyMessage="El sistema no tiene lecturas para los filtros."
                    />
                    <div className={styles.pager}>
                      <span>
                        Mostrando {offset + 1}–
                        {Math.min(offset + limit, readingsPage.total)} de{" "}
                        {readingsPage.total}
                      </span>
                      <div className={styles.pagerActions}>
                        <Button
                          variant="secondary"
                          size="small"
                          disabled={offset === 0}
                          onClick={() => setOffset(Math.max(0, offset - limit))}
                        >
                          Anterior
                        </Button>
                        <Button
                          variant="secondary"
                          size="small"
                          disabled={offset + limit >= readingsPage.total}
                          onClick={() => setOffset(offset + limit)}
                        >
                          Siguiente
                        </Button>
                      </div>
                    </div>
                  </>
                ) : (
                  <EmptyState
                    title="Sin lecturas crudas"
                    description="Cuando el simulador automático o la ingesta envíen lecturas aparecerán aquí."
                  />
                )}
              </div>
            </section>

            <div className={styles.twoColumns}>
              <section className={sharedStyles.panel}>
                <div className={sharedStyles.panelHeader}>
                  <div>
                    <h2 className={sharedStyles.panelTitle}>
                      Estadísticas del sistema
                    </h2>
                    <p className={sharedStyles.panelSubtitle}>
                      {GRANULARITY_LABELS[granularity]} ·{" "}
                      {selectedSystem?.name ?? "Sistema"}
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {systemStatsQuery.data?.length ?? 0} grupos
                  </Badge>
                </div>
                <div
                  className={sharedStyles.panelBody}
                  style={{ paddingTop: 12 }}
                >
                  {systemStatsQuery.isPending ? (
                    <LoadingState label="Calculando estadísticas…" />
                  ) : systemStatsQuery.isError ? (
                    <ErrorState
                      message="No fue posible calcular las estadísticas del sistema."
                      onRetry={() => void systemStatsQuery.refetch()}
                    />
                  ) : (
                    <DataTable
                      rows={systemStatsQuery.data ?? []}
                      columns={statsColumns}
                      getRowId={(row) =>
                        `${row.idSystem}-${row.sensorType}-${row.periodStart?.toISOString() ?? "all"}`
                      }
                      caption="Estadísticas de lecturas del sistema"
                      emptyMessage="No hay lecturas para calcular estadísticas."
                    />
                  )}
                </div>
              </section>

              <section className={sharedStyles.panel}>
                <div className={sharedStyles.panelHeader}>
                  <div>
                    <h2 className={sharedStyles.panelTitle}>
                      Estadísticas de la línea
                    </h2>
                    <p className={sharedStyles.panelSubtitle}>
                      {GRANULARITY_LABELS[granularity]} ·{" "}
                      {lines.find((line) => line.id === lineId)?.name ??
                        "Línea"}
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {lineStatsQuery.data?.length ?? 0} grupos
                  </Badge>
                </div>
                <div
                  className={sharedStyles.panelBody}
                  style={{ paddingTop: 12 }}
                >
                  {lineStatsQuery.isPending ? (
                    <LoadingState label="Calculando estadísticas de línea…" />
                  ) : lineStatsQuery.isError ? (
                    <ErrorState
                      message="No fue posible calcular las estadísticas de la línea."
                      onRetry={() => void lineStatsQuery.refetch()}
                    />
                  ) : (
                    <DataTable
                      rows={lineStatsQuery.data ?? []}
                      columns={statsColumns}
                      getRowId={(row) =>
                        `${row.idSystem}-${row.sensorType}-${row.periodStart?.toISOString() ?? "all"}`
                      }
                      caption="Estadísticas de lecturas de la línea"
                      emptyMessage="No hay lecturas en la línea para los filtros."
                    />
                  )}
                </div>
              </section>
            </div>
          </>
        ) : null}

        {canManage ? (
          <>
            <div className={styles.twoColumns}>
              <section className={sharedStyles.panel}>
                <div className={sharedStyles.panelHeader}>
                  <div>
                    <h2 className={sharedStyles.panelTitle}>
                      Enviar lecturas de prueba
                    </h2>
                    <p className={sharedStyles.panelSubtitle}>
                      Construye un lote y envíalo a POST
                      /equipment/:id/readings.
                    </p>
                  </div>
                  <Upload size={17} aria-hidden="true" />
                </div>
                <div className={sharedStyles.panelBody}>
                  <div className={styles.ingestForm}>
                    <div className="field">
                      <label className="label" htmlFor="ingest-type">
                        Sensor
                      </label>
                      <select
                        id="ingest-type"
                        className="select"
                        value={draftType}
                        onChange={(event) => {
                          const next = event.target.value as RawSensorType;
                          setDraftType(next);
                          setDraftValue(DRAFT_DEFAULTS[next]);
                        }}
                      >
                        {RAW_SENSOR_TYPES.map((type) => (
                          <option key={type} value={type}>
                            {RAW_SENSOR_LABELS[type]}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="ingest-date">
                        Fecha de medición
                      </label>
                      <input
                        id="ingest-date"
                        className="input"
                        type="datetime-local"
                        value={draftMeasuredAt}
                        onChange={(event) =>
                          setDraftMeasuredAt(event.target.value)
                        }
                      />
                    </div>
                    <div className="field">
                      <label className="label" htmlFor="ingest-value">
                        Valor ({RAW_SENSOR_UNITS[draftType]})
                      </label>
                      <input
                        id="ingest-value"
                        className="input"
                        type="number"
                        step="any"
                        value={draftValue}
                        onChange={(event) => setDraftValue(event.target.value)}
                      />
                    </div>
                    <Button
                      variant="secondary"
                      size="small"
                      icon={<Plus size={14} aria-hidden="true" />}
                      onClick={handleAddToBatch}
                    >
                      Agregar al lote
                    </Button>
                  </div>

                  {batch.length > 0 ? (
                    <div className={styles.batchList}>
                      {batch.map((item, index) => (
                        <div
                          className={styles.batchRow}
                          key={`${item.sensor_type}-${item.measured_at}-${index}`}
                        >
                          <span>
                            <strong>
                              {RAW_SENSOR_LABELS[item.sensor_type]}
                            </strong>{" "}
                            {formatNumber(item.value, 2)}{" "}
                            {RAW_SENSOR_UNITS[item.sensor_type]} ·{" "}
                            {formatDateTime(item.measured_at)}
                          </span>
                          <Button
                            variant="ghost"
                            size="small"
                            iconOnly
                            aria-label={`Quitar lectura ${index + 1}`}
                            icon={<Trash2 size={14} aria-hidden="true" />}
                            onClick={() =>
                              setBatch((current) =>
                                current.filter((_, i) => i !== index),
                              )
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="hint">
                      El lote está vacío. Agrega al menos una lectura para
                      enviarla.
                    </p>
                  )}

                  <div className={styles.ingestActions}>
                    <Button
                      icon={<Upload size={15} aria-hidden="true" />}
                      disabled={batch.length === 0 || ingest.isPending}
                      onClick={() => void handleIngest()}
                    >
                      {ingest.isPending
                        ? "Enviando lote…"
                        : `Enviar lote (${batch.length})`}
                    </Button>
                    {batch.length > 0 ? (
                      <Button
                        variant="ghost"
                        size="small"
                        onClick={() => setBatch([])}
                        disabled={ingest.isPending}
                      >
                        Limpiar
                      </Button>
                    ) : null}
                  </div>
                </div>
              </section>

              <section className={sharedStyles.panel}>
                <div className={sharedStyles.panelHeader}>
                  <div>
                    <h2 className={sharedStyles.panelTitle}>
                      Lecturas rechazadas
                    </h2>
                    <p className={sharedStyles.panelSubtitle}>
                      Registros descartados por el backend para el sistema
                      seleccionado.
                    </p>
                  </div>
                  <Badge tone="neutral">
                    {rejectedQuery.data?.total ?? 0} rechazadas
                  </Badge>
                </div>
                <div
                  className={sharedStyles.panelBody}
                  style={{ paddingTop: 12 }}
                >
                  {rejectedQuery.isPending ? (
                    <LoadingState label="Cargando lecturas rechazadas…" />
                  ) : rejectedQuery.isError ? (
                    <ErrorState
                      message="No fue posible cargar las lecturas rechazadas."
                      onRetry={() => void rejectedQuery.refetch()}
                    />
                  ) : rejectedQuery.data &&
                    rejectedQuery.data.items.length > 0 ? (
                    <DataTable
                      rows={rejectedQuery.data.items}
                      columns={rejectedColumns}
                      getRowId={(row) =>
                        `${row.receivedAt.toISOString()}-${row.reason}-${row.raw.slice(0, 16)}`
                      }
                      caption="Lecturas rechazadas del sistema"
                      initialSort={{ key: "receivedAt", direction: "desc" }}
                      emptyMessage="No hay lecturas rechazadas."
                    />
                  ) : (
                    <EmptyState
                      title="Sin lecturas rechazadas"
                      description="Las lecturas inválidas enviadas al backend aparecerán aquí."
                    />
                  )}
                </div>
              </section>
            </div>
          </>
        ) : null}
      </div>

      <Note>
        Las lecturas crudas usan los contratos de la API (temperatura en °C,
        vibración en mm/s y presión en kPa). Con «Tiempo real» activo, la vista
        consulta cada segundo las últimas lecturas del sistema sin recargar la
        página.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
