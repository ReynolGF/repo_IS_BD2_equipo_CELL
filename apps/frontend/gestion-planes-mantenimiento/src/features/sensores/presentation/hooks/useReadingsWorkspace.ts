/**
 * Hook orquestador de la página `/sensors/readings`: sincroniza líneas y sistemas con el reducer, lanza consultas de lecturas, rechazadas, estadísticas y estado, y expone acciones de actualización de estado e ingesta.
 */

import { useEffect, useMemo } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { canManageSensors, canReadSensors } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import { useSystems } from "#/features/systems/presentation/hooks/systemHooks";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import {
  ingestReadingSchema,
  ingestReadingsBatchSchema,
} from "../../application/schemas/sensorReading.schema";
import { RAW_SYSTEM_STATUS_LABELS } from "../../domain/entities/sensorReading";
import { useIngestReadings } from "./useIngestReadings";
import { useLineReadingStats, useSystemReadingStats } from "./useReadingStats";
import { useRejectedReadings } from "./useRejectedReadings";
import { useSensorAutoSimulation } from "./useSensorAutoSimulation";
import { useSystemReadings } from "./useSystemReadings";
import {
  useLineSystemStatus,
  useSystemStatus,
  useUpdateSystemStatus,
} from "./useSystemStatus";
import { useReadingsDispatch, useReadingsState } from "../state/readingsContext";
import { localDateTimeInput } from "../state/readingsReducer";

/**
 * Consultas, sincronización y acciones de la página de lecturas. La página solo
 * se encarga de componer la interfaz con estos datos.
 *
 * @param simulationEnabled - Activa la simulación opt-in de lecturas (por defecto `false`).
 * Solo tiene efecto con roles que pueden ingerir lecturas (técnico o administrador).
 */
export function useReadingsWorkspace(simulationEnabled = false) {
  const { can } = useAuthorization();
  useSensorAutoSimulation(simulationEnabled);
  const pushToast = useToastStore((state) => state.push);
  const linesQuery = useLines();
  const systemsQuery = useSystems(true, false);
  const canManage = can(canManageSensors);
  const canRead = can(canReadSensors);

  const lines = useMemo(() => linesQuery.data ?? [], [linesQuery.data]);
  const systems = useMemo(() => systemsQuery.data ?? [], [systemsQuery.data]);
  const state = useReadingsState();
  const dispatch = useReadingsDispatch();
  const {
    lineId,
    systemId,
    sensorType,
    granularity,
    limit,
    offset,
    live,
    statusDraft,
    batch,
  } = state;

  useEffect(() => {
    dispatch({ type: "lines/synced", lineIds: lines.map((line) => line.id) });
  }, [lines, dispatch]);

  const lineSystems = useMemo(
    () =>
      systems.filter(
        (item) => item.lineId === lineId || item.lineIds.includes(lineId),
      ),
    [systems, lineId],
  );
  const lineSystemIds = useMemo(
    () => lineSystems.map((item) => item.id),
    [lineSystems],
  );
  useEffect(() => {
    dispatch({ type: "systems/synced", systemIds: lineSystemIds });
  }, [lineSystemIds, dispatch]);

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
  const liveReadingsQuery = useSystemReadings(systemId, liveQueryPayload, {
    enabled: canRead && Boolean(systemId),
    live: live && canRead,
  });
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
    if (!statusQuery.data) return;
    dispatch({
      type: "status/synced",
      status: statusQuery.data.operationalStatus,
    });
  }, [statusQuery.data, dispatch]);

  const systemName = (id: string) =>
    systems.find((item) => item.id === id)?.name ?? id;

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
    const date = new Date(state.draftMeasuredAt);
    if (Number.isNaN(date.getTime())) {
      dispatch({
        type: "draft/errorsSet",
        errors: { measured_at: "Ingresa una fecha de medición válida." },
      });
      return;
    }
    if (batch.length >= 1000) {
      dispatch({
        type: "draft/errorsSet",
        errors: { readings: "El lote admite como máximo 1000 lecturas." },
      });
      return;
    }
    const numeric =
      state.draftValue.trim() === "" ? Number.NaN : Number(state.draftValue);
    const validation = validateForm(ingestReadingSchema, {
      sensor_type: state.draftType,
      measured_at: date.toISOString(),
      value: numeric,
    });
    if (!validation.success) {
      dispatch({ type: "draft/errorsSet", errors: validation.errors });
      return;
    }
    dispatch({
      type: "batch/added",
      reading: validation.data,
      measuredAt: localDateTimeInput(),
    });
  };

  const handleIngest = async () => {
    if (!systemId || batch.length === 0) return;
    const validation = validateForm(ingestReadingsBatchSchema, {
      readings: batch,
    });
    if (!validation.success) {
      dispatch({
        type: "draft/errorsSet",
        errors: { readings: validation.message },
      });
      pushToast({
        tone: "error",
        title: "Lote inválido",
        description: validation.message,
      });
      return;
    }
    try {
      const result = await ingest.mutateAsync({
        systemId,
        readings: validation.data.readings,
      });
      pushToast({
        tone: "success",
        title: "Lote enviado",
        description: `Aceptadas: ${result.accepted} · duplicadas: ${result.duplicates} · rechazadas: ${result.rejected}.`,
      });
      dispatch({ type: "batch/cleared" });
    } catch (caught) {
      pushToast({
        tone: "error",
        title: "No se pudo enviar el lote",
        description: getErrorMessage(caught),
      });
    }
  };

  const liveTimestamp = liveReadingsQuery.dataUpdatedAt
    ? formatDateTime(new Date(liveReadingsQuery.dataUpdatedAt))
    : "—";
  const lineName = lines.find((line) => line.id === lineId)?.name ?? "Línea";

  return {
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
  };
}
