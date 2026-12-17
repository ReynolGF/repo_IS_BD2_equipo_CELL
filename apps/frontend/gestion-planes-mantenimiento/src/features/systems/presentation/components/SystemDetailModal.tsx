/**
 * Modal de detalle de un equipo con descripción, estado, criticidad, líneas, actualización y acceso a lecturas de sensores.
 */

import { Link } from "@tanstack/react-router";
import { ArrowUpRight } from "lucide-react";
import { canReadSensors } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  CriticalityBadge,
  EquipmentStatusBadge,
} from "#/shared/components/DomainBadge";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatRelative } from "#/shared/utils/formatRelative";
import { useSystem } from "../hooks/systemHooks";
import sharedStyles from "#/shared/styles/components.module.css";

interface SystemDetailModalProps {
  systemId: string | null;
  onClose: () => void;
}

/**
 * Detalle de sistema/equipo cargado con `useSystem`.
 *
 * @param props - `systemId` (null cierra) y `onClose`.
 */
export function SystemDetailModal({
  systemId,
  onClose,
}: SystemDetailModalProps) {
  const query = useSystem(systemId ?? undefined);
  const { can } = useAuthorization();
  const system = query.data;

  const items: DetailItem[] = system
    ? [
        {
          label: "Descripción",
          value: system.description || "Sin descripción registrada.",
          wide: true,
        },
        {
          label: "Estado operativo",
          value: <EquipmentStatusBadge status={system.status} />,
        },
        {
          label: "Criticidad",
          value: system.criticality ? (
            <CriticalityBadge criticality={system.criticality} />
          ) : (
            "No disponible"
          ),
        },
        {
          label: "Líneas asociadas",
          value:
            system.lineNames.length > 0
              ? system.lineNames.join(", ")
              : "Sin línea asignada",
          wide: true,
        },
        {
          label: "Actualización del estado",
          value: `${formatRelative(system.statusUpdatedAt)} · ${formatDateTime(system.statusUpdatedAt)}`,
          wide: true,
        },
        { label: "Identificador", value: system.id },
      ]
    : [];

  const footer =
    system && can(canReadSensors) ? (
      <Link
        to="/sensors"
        search={{
          system: system.id,
          line: "",
          range: "24h",
          metric: "vibration",
        }}
        className={`${sharedStyles.button} ${sharedStyles.secondary}`}
      >
        Ver lecturas de sensores
        <ArrowUpRight size={15} aria-hidden="true" />
      </Link>
    ) : undefined;

  return (
    <DetailModal
      open={Boolean(systemId)}
      onClose={onClose}
      title={system?.name ?? "Detalle del sistema o equipo"}
      description="Información operativa registrada del equipo."
      loading={query.isPending}
      loadingLabel="Cargando detalle del equipo…"
      error={query.isError}
      errorMessage="No fue posible obtener el detalle del equipo."
      onRetry={() => void query.refetch()}
      footer={footer}
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
