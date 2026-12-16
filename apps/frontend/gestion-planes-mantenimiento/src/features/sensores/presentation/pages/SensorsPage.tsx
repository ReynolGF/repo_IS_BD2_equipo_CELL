import { useMemo, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Database, RefreshCw } from "lucide-react";
import { canAccessLine } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  SystemDetailModal,
} from "#/features/systems/presentation/components/SystemDetailModal";
import { useSystems } from "#/features/systems/presentation/hooks/systemHooks";
import { Button } from "#/shared/components/Button";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { SENSOR_METRIC_UNITS } from "../../domain/entities/sensorMetrics";
import type { SensorSeries } from "../../domain/entities/sensorSeries";
import { LiveMonitoringPanel } from "../components/LiveMonitoringPanel";
import { SensorFilters } from "../components/SensorFilters";
import { SensorHistoryCharts } from "../components/SensorHistoryCharts";
import { SensorHistoryTable } from "../components/SensorHistoryTable";
import { SensorKpis } from "../components/SensorKpis";
import { useLiveSensorHistory } from "../hooks/useLiveSensorHistory";
import { useLiveSensors } from "../hooks/useLiveSensors";
import { useSensorAutoSimulation } from "../hooks/useSensorAutoSimulation";
import { useSensorSeries } from "../hooks/useSensorSeries";
import {
  aggregateStatus,
  buildHistoryChartData,
  type SensorsSearch,
} from "../utils/sensorPresentation";
import { formatRelative } from "#/shared/utils/formatRelative";
import sharedStyles from "#/shared/styles/components.module.css";

export type { SensorsSearch };

interface SensorsPageProps {
  search: SensorsSearch;
  onSearchChange: (patch: Partial<SensorsSearch>) => void;
}

const EMPTY_SERIES: SensorSeries[] = [];

export function SensorsPage({ search, onSearchChange }: SensorsPageProps) {
  const navigate = useNavigate();
  const { user, can } = useAuthorization();
  useSensorAutoSimulation();
  const systemsQuery = useSystems(true, false);
  const [liveSystemId, setLiveSystemId] = useState("");
  const [detailSystemId, setDetailSystemId] = useState<string | null>(null);

  const allSystems = (systemsQuery.data ?? []).filter(
    (item) => !user || can(canAccessLine(item.lineId)),
  );
  const lineOptions = [
    ...new Map(allSystems.map((item) => [item.lineId, item.lineName])).entries(),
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
  const liveHistory = useLiveSensorHistory();

  const series = historyQuery.data ?? EMPTY_SERIES;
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

  const currentMetricSeries = series.filter(
    (item) => item.metric === search.metric,
  );
  const unit =
    currentMetricSeries[0]?.unit ??
    liveRows.find((item) => item.metrics[search.metric])?.metrics[search.metric]
      ?.unit ??
    SENSOR_METRIC_UNITS[search.metric];
  const chartData = useMemo(
    () => buildHistoryChartData(series, search.range),
    [series, search.range],
  );

  const chartTitle = search.system
    ? (currentMetricSeries[0]?.systemName ?? focusedSystem?.name ?? "Sistema")
    : search.line
      ? (lineOptions.find(([id]) => id === search.line)?.[1] ?? "Línea")
      : "Todas las líneas";

  const liveScopeLabel = focusedSystem
    ? `${focusedSystem.name} · ${focusedSystem.lineName}`
    : "Selecciona un sistema para monitorear";

  const updatedLabel = liveQuery.isFetching
    ? "Sincronizando…"
    : liveQuery.isError
      ? "Sin conexión en vivo"
      : `En vivo · ${liveTimestamp}`;

  return (
    <div className={sharedStyles.page}>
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
            >
              Actualizar
            </Button>
          </>
        }
      />

      <SensorFilters
        search={search}
        lineOptions={lineOptions}
        systemOptions={systemOptions}
        onSearchChange={onSearchChange}
      />

      <SensorKpis
        focusedSystemName={focusedSystem?.name}
        focusedLiveSystem={focusedLiveSystem}
        liveRowsCount={liveRows.length}
        liveAlerts={liveAlerts}
        liveIsError={liveQuery.isError}
        updatedLabel={updatedLabel}
      />

      <LiveMonitoringPanel
        systemOptions={systemOptions}
        selectedSystemId={effectiveLiveSystemId}
        onSelectSystem={setLiveSystemId}
        focusedLiveSystem={focusedLiveSystem}
        liveScopeLabel={liveScopeLabel}
        updatedLabel={updatedLabel}
        isPending={liveQuery.isPending}
        isError={liveQuery.isError}
        isSuccess={liveQuery.isSuccess}
        onRetry={() => void liveQuery.refetch()}
        liveHistory={liveHistory}
      />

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
          <SensorHistoryCharts
            metric={search.metric}
            range={search.range}
            chartTitle={chartTitle}
            unit={unit}
            chartData={chartData}
            metricSeries={currentMetricSeries}
            systemStatus={systemStatus}
            isFetching={historyQuery.isFetching}
          />
          <SensorHistoryTable
            series={series}
            metric={search.metric}
            unit={unit}
            onSelectSystem={setDetailSystemId}
          />
        </>
      ) : null}

      <Note>
        Las lecturas en vivo se actualizan cada segundo y se alimentan
        automáticamente mientras la vista está abierta con un usuario técnico o
        administrador. El histórico se calcula con las lecturas registradas en la
        ventana elegida. Unidades, frecuencia de muestreo, retención y umbrales
        oficiales deben confirmarse con el servicio de sensores.
      </Note>

      <SystemDetailModal
        systemId={detailSystemId}
        onClose={() => setDetailSystemId(null)}
      />
    </div>
  );
}
