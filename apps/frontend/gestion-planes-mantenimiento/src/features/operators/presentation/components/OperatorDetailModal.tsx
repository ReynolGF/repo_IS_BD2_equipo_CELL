/**
 * Modal de detalle de un operario con datos, turno, líneas, cumplimiento, planes activos y reinspecciones.
 */

import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { useOperator } from "../hooks/operatorHooks";
import sharedStyles from "#/shared/styles/components.module.css";

interface OperatorDetailModalProps {
  operatorId: string | null;
  onClose: () => void;
}

/**
 * Detalle de operario cargado con `useOperator`.
 *
 * @param props - `operatorId` y `onClose`.
 */
export function OperatorDetailModal({
  operatorId,
  onClose,
}: OperatorDetailModalProps) {
  const query = useOperator(operatorId ?? undefined);
  const operator = query.data;

  const items: DetailItem[] = operator
    ? [
        {
          label: "Operario",
          wide: true,
          value: (
            <span className={sharedStyles.detailBadges}>
              <Avatar name={operator.name} soft size={30} />
              <strong>{operator.name}</strong>
              <Badge tone={operator.isActive ? "success" : "neutral"} dot>
                {operator.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </span>
          ),
        },
        { label: "Correo", value: operator.email || "—" },
        { label: "Turno", value: <Badge tone="info">{operator.shiftName}</Badge> },
        {
          label: "Edad",
          value: operator.age !== null ? `${operator.age} años` : "No registrada",
        },
        {
          label: "Líneas asignadas",
          wide: true,
          value:
            operator.lineNames.length > 0 ? (
              <span className={sharedStyles.detailChips}>
                {operator.lineNames.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </span>
            ) : (
              "Sin líneas asignadas"
            ),
        },
        {
          label: "Cumplimiento",
          value: (
            <span className={sharedStyles.detailProgress}>
              <ProgressBar
                value={operator.compliance}
                tone={operator.compliance >= 85 ? "success" : "warning"}
                label={`Cumplimiento de ${operator.name}`}
              />
              <span>{operator.compliance}%</span>
            </span>
          ),
        },
        { label: "Planes activos", value: operator.assignedPlans },
        { label: "Reinspecciones", value: operator.reinspections },
        { label: "Identificador", value: operator.id },
      ]
    : [];

  return (
    <DetailModal
      open={Boolean(operatorId)}
      onClose={onClose}
      title={operator?.name ?? "Detalle del operario"}
      description="Información del operario, turno y líneas asignadas."
      loading={query.isPending}
      loadingLabel="Cargando detalle del operario…"
      error={query.isError}
      errorMessage="No fue posible obtener el detalle del operario."
      onRetry={() => void query.refetch()}
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
