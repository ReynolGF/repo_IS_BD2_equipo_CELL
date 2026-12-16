/**
 * Modal de detalle de turno con líneas, operarios, cumplimiento promedio, planes activos y reinspecciones.
 */

import { Avatar } from "#/shared/components/Avatar";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { ProgressBar } from "#/shared/components/ProgressBar";
import type { Shift } from "../../domain/models/Shift";
import styles from "../styles/shifts.module.css";
import sharedStyles from "#/shared/styles/components.module.css";

interface ShiftDetailModalProps {
  shift: Shift | null;
  onClose: () => void;
}

/**
 * Detalle de un turno ya calculado.
 *
 * @param props - `shift` (null cierra) y `onClose`.
 */
export function ShiftDetailModal({ shift, onClose }: ShiftDetailModalProps) {
  const items: DetailItem[] = shift
    ? [
        {
          label: "Líneas asociadas",
          wide: true,
          value:
            shift.lineNames.length > 0 ? (
              <span className={sharedStyles.detailChips}>
                {shift.lineNames.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </span>
            ) : (
              "Sin líneas asociadas"
            ),
        },
        { label: "Operarios", value: shift.operators.length },
        { label: "Planes activos", value: shift.activePlans },
        {
          label: "Cumplimiento promedio",
          value: `${shift.averageCompliance}%`,
        },
        { label: "Reinspecciones", value: shift.reinspections },
        {
          label: "Operarios del turno",
          wide: true,
          value:
            shift.operators.length > 0 ? (
              <ul className={styles.detailOperatorList}>
                {shift.operators.map((operator) => (
                  <li key={operator.id} className={styles.detailOperatorRow}>
                    <Avatar name={operator.name} soft size={30} />
                    <div className={styles.detailOperatorMeta}>
                      <strong>{operator.name}</strong>
                      <span>{operator.compliance}% cumplimiento</span>
                    </div>
                    <div className={styles.detailOperatorProgress}>
                      <ProgressBar
                        value={operator.compliance}
                        tone={
                          operator.compliance >= 85 ? "success" : "warning"
                        }
                        label={`Cumplimiento de ${operator.name}`}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              "Sin operarios asociados."
            ),
        },
      ]
    : [];

  return (
    <DetailModal
      open={Boolean(shift)}
      onClose={onClose}
      title={shift ? `Turno ${shift.name}` : "Detalle del turno"}
      description="Resumen de operarios, líneas y cumplimiento del turno."
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
