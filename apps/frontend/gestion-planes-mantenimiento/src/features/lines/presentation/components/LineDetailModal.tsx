/**
 * Modal de detalle de una línea con proceso, conteo de equipos, alertas, planes activos, cumplimiento y equipos cubiertos.
 */

import { EquipmentStatusBadge } from "#/shared/components/DomainBadge";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { useLine } from "../hooks/lineHooks";
import styles from "../styles/lines.module.css";

interface LineDetailModalProps {
  lineId: string | null;
  onClose: () => void;
}

/**
 * Detalle de línea cargado con `useLine`.
 *
 * @param props - `lineId` (null cierra) y `onClose`.
 * @returns `DetailModal` con estados de carga/error y lista de equipos con su estado.
 */
export function LineDetailModal({ lineId, onClose }: LineDetailModalProps) {
  const query = useLine(lineId ?? undefined);
  const line = query.data;

  const items: DetailItem[] = line
    ? [
        { label: "Proceso", value: line.process || "Sin proceso", wide: true },
        { label: "Sistemas / equipos", value: line.equipmentCount },
        { label: "En riesgo", value: line.atRiskCount },
        { label: "Planes activos", value: line.activePlans },
        { label: "Cumplimiento", value: `${line.compliance}%` },
        {
          label: "Equipos cubiertos",
          wide: true,
          value:
            line.equipment.length > 0 ? (
              <ul className={styles.detailEquipmentList}>
                {line.equipment.map((equipment) => (
                  <li key={equipment.id} className={styles.detailEquipmentRow}>
                    <span>{equipment.name}</span>
                    <EquipmentStatusBadge status={equipment.status} />
                  </li>
                ))}
              </ul>
            ) : (
              "Sin equipos asociados."
            ),
        },
        { label: "Identificador", value: line.id },
      ]
    : [];

  return (
    <DetailModal
      open={Boolean(lineId)}
      onClose={onClose}
      title={line?.name ?? "Detalle de la línea"}
      description="Información de la línea de producción y sus equipos."
      loading={query.isPending}
      loadingLabel="Cargando detalle de la línea…"
      error={query.isError}
      errorMessage="No fue posible obtener el detalle de la línea."
      onRetry={() => void query.refetch()}
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
