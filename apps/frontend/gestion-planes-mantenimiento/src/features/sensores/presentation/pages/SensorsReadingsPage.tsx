/**
 * Página `/sensors/readings`: envuelve el contenido en `ReadingsProvider` y compone filtros, lecturas en vivo, estado por sistema y línea, lecturas crudas paginadas, estadísticas, ingesta manual y lecturas rechazadas según permisos.
 */

import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { ArrowLeft, Play, RefreshCw, Square } from "lucide-react";
import { Button } from "#/shared/components/Button";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { IngestReadingsPanel } from "../components/IngestReadingsPanel";
import { LiveReadingsPanel } from "../components/LiveReadingsPanel";
import { RawReadingsPanel } from "../components/RawReadingsPanel";
import { ReadingStatsPanel } from "../components/ReadingStatsPanel";
import { ReadingsFilters } from "../components/ReadingsFilters";
import { RejectedReadingsPanel } from "../components/RejectedReadingsPanel";
import {
  LineSystemsStatusPanel,
  SystemStatusPanel,
} from "../components/SystemStatusPanels";
import { useReadingsWorkspace } from "../hooks/useReadingsWorkspace";
import { ReadingsProvider } from "../state/ReadingsProvider";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/sensor-readings.module.css";

/**
 * Página de lecturas y estado.
 *
 * Envuelve `SensorsReadingsContent` en `ReadingsProvider`. `SensorsReadingsContent` usa `useReadingsWorkspace` y muestra bloques condicionados por `canRead` (lecturas/estadísticas) y `canManage` (ingesta y rechazadas).
 */
export function SensorsReadingsPage() {
  return (
    <ReadingsProvider>
      <SensorsReadingsContent />
    </ReadingsProvider>
  );
}

function SensorsReadingsContent() {
  const [simulation, setSimulation] = useState(false);
  const workspace = useReadingsWorkspace(simulation);
  const {
    canManage,
    canRead,
    lines,
    systems,
    lineSystems,
    lineName,
    selectedSystem,
    systemId,
    lineId,
    systemName,
    liveTimestamp,
    readingsQuery,
    liveReadingsQuery,
    rejectedQuery,
    systemStatsQuery,
    lineStatsQuery,
    statusQuery,
    lineStatusQuery,
    updateStatus,
    ingest,
    handleUpdateStatus,
    handleAddToBatch,
    handleIngest,
  } = workspace;

  const refreshAll = () => {
    void readingsQuery.refetch();
    void liveReadingsQuery.refetch();
    void rejectedQuery.refetch();
    void systemStatsQuery.refetch();
    void lineStatsQuery.refetch();
    void statusQuery.refetch();
    void lineStatusQuery.refetch();
  };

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
      >
        <ArrowLeft size={15} aria-hidden="true" /> Volver a sensores
      </Link>

      <PageHeader
        eyebrow="Telemetría · Lecturas compatibles"
        title="Lecturas y estado de sensores"
        description="Consulta lecturas crudas, rechazadas y estadísticas por sistema o línea; actualiza el estado operativo y envía lotes de prueba compatibles con la API."
        actions={
          <>
            {canManage ? (
              <Button
                variant={simulation ? "danger" : "ghost"}
                icon={
                  simulation ? (
                    <Square size={14} aria-hidden="true" />
                  ) : (
                    <Play size={15} aria-hidden="true" />
                  )
                }
                onClick={() => setSimulation((active) => !active)}
              >
                {simulation ? "Detener simulación" : "Simular lecturas"}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              icon={<RefreshCw size={16} aria-hidden="true" />}
              onClick={refreshAll}
            >
              Actualizar
            </Button>
          </>
        }
      />

      <ReadingsFilters
        lines={lines}
        lineSystems={lineSystems}
        selectedSystem={selectedSystem}
        canRead={canRead}
      />

      {!canRead ? (
        <Note>
          Tu rol puede consultar el estado operativo de los sistemas, pero no
          las lecturas crudas ni las estadísticas.
        </Note>
      ) : null}

      <div className={styles.sectionStack}>
        {canRead ? (
          <LiveReadingsPanel
            items={liveReadingsQuery.data?.items}
            isPending={liveReadingsQuery.isPending}
            isError={liveReadingsQuery.isError}
            onRetry={() => void liveReadingsQuery.refetch()}
            liveTimestamp={liveTimestamp}
          />
        ) : null}

        <div className={styles.twoColumns}>
          <SystemStatusPanel
            selectedSystem={selectedSystem}
            isPending={statusQuery.isPending}
            isError={statusQuery.isError}
            data={statusQuery.data}
            onRetry={() => void statusQuery.refetch()}
            canManage={canManage}
            isUpdating={updateStatus.isPending}
            onUpdateStatus={() => void handleUpdateStatus()}
          />
          <LineSystemsStatusPanel
            items={lineStatusQuery.data}
            isPending={lineStatusQuery.isPending}
            isError={lineStatusQuery.isError}
            onRetry={() => void lineStatusQuery.refetch()}
            systems={systems}
          />
        </div>

        {canRead ? (
          <>
            <RawReadingsPanel
              selectedSystemName={selectedSystem?.name}
              isPending={readingsQuery.isPending}
              isError={readingsQuery.isError}
              onRetry={() => void readingsQuery.refetch()}
              page={readingsQuery.data}
            />

            <div className={styles.twoColumns}>
              <ReadingStatsPanel
                title="Estadísticas del sistema"
                scopeName={selectedSystem?.name ?? "Sistema"}
                caption="Estadísticas de lecturas del sistema"
                emptyMessage="No hay lecturas para calcular estadísticas."
                errorMessage="No fue posible calcular las estadísticas del sistema."
                rows={systemStatsQuery.data}
                isPending={systemStatsQuery.isPending}
                isError={systemStatsQuery.isError}
                onRetry={() => void systemStatsQuery.refetch()}
                systemName={systemName}
              />
              <ReadingStatsPanel
                title="Estadísticas de la línea"
                scopeName={lineName}
                caption="Estadísticas de lecturas de la línea"
                emptyMessage="No hay lecturas en la línea para los filtros."
                errorMessage="No fue posible calcular las estadísticas de la línea."
                rows={lineStatsQuery.data}
                isPending={lineStatsQuery.isPending}
                isError={lineStatsQuery.isError}
                onRetry={() => void lineStatsQuery.refetch()}
                systemName={systemName}
              />
            </div>
          </>
        ) : null}

        {canManage ? (
          <div className={styles.twoColumns}>
            <IngestReadingsPanel
              isSubmitting={ingest.isPending}
              onAddToBatch={handleAddToBatch}
              onIngest={() => void handleIngest()}
            />
            <RejectedReadingsPanel
              data={rejectedQuery.data}
              isPending={rejectedQuery.isPending}
              isError={rejectedQuery.isError}
              onRetry={() => void rejectedQuery.refetch()}
            />
          </div>
        ) : null}
      </div>

      <Note>
        Las lecturas crudas usan los contratos de la API (temperatura en °C,
        vibración en mm/s y presión en kPa). Con «Tiempo real» activo, la vista
        consulta cada segundo las últimas lecturas del sistema sin recargar la
        página.
      </Note>
    </div>
  );
}
