/**
 * Modal de detalle de una tarea con descripción, equipo, línea, tipo, criticidad, creador, usos, ejecuciones y fecha.
 */

import { CriticalityBadge, TaskTypeBadge } from "#/shared/components/DomainBadge";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { formatDate } from "#/shared/utils/formatDate";
import { formatNumber } from "#/shared/utils/formatNumber";
import { useTask } from "../hooks/taskHooks";

interface TaskDetailModalProps {
  taskId: string | null;
  onClose: () => void;
}

/**
 * Detalle de tarea cargado con `useTask`.
 *
 * @param props - `taskId` y `onClose`.
 */
export function TaskDetailModal({ taskId, onClose }: TaskDetailModalProps) {
  const query = useTask(taskId ?? undefined);
  const task = query.data;

  const items: DetailItem[] = task
    ? [
        { label: "Descripción", value: task.description, wide: true },
        { label: "Sistema / equipo", value: task.systemName },
        { label: "Línea", value: task.lineName || "Sin línea" },
        { label: "Tipo", value: <TaskTypeBadge type={task.type} /> },
        {
          label: "Criticidad",
          value: <CriticalityBadge criticality={task.criticality} />,
        },
        { label: "Creador", value: task.createdByName || "—" },
        {
          label: "Usos en planes",
          value: formatNumber(task.usageCount ?? 0),
        },
        {
          label: "Veces ejecutada",
          value:
            task.timesExecuted !== null
              ? formatNumber(task.timesExecuted)
              : "—",
        },
        {
          label: "Fecha de registro",
          value: task.createdAt ? formatDate(task.createdAt) : "No registrada",
        },
        ...(task.duration !== null
          ? [{ label: "Duración", value: `${task.duration} min` }]
          : []),
      ]
    : [];

  return (
    <DetailModal
      open={Boolean(taskId)}
      onClose={onClose}
      title="Detalle de la tarea"
      description={
        task
          ? `${task.systemName}${task.lineName ? ` · ${task.lineName}` : ""}`
          : "Consulta la información registrada en el catálogo."
      }
      loading={query.isPending}
      loadingLabel="Cargando detalle de la tarea…"
      error={query.isError}
      errorMessage="No fue posible obtener el detalle de la tarea."
      onRetry={() => void query.refetch()}
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
