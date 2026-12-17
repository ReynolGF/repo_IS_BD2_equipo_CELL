/**
 * Modal de detalle de un técnico con datos, especialidad, líneas autorizadas, permisos y métricas.
 */

import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { DetailList } from "#/shared/components/DetailList";
import type { DetailItem } from "#/shared/components/DetailList";
import { DetailModal } from "#/shared/components/DetailModal";
import { useTechnician } from "../hooks/technicianHooks";
import sharedStyles from "#/shared/styles/components.module.css";

interface TechnicianDetailModalProps {
  technicianId: string | null;
  onClose: () => void;
}

/**
 * Detalle de técnico cargado con `useTechnician`.
 *
 * @param props - `technicianId` y `onClose`.
 */
export function TechnicianDetailModal({
  technicianId,
  onClose,
}: TechnicianDetailModalProps) {
  const query = useTechnician(technicianId ?? undefined);
  const technician = query.data;

  const items: DetailItem[] = technician
    ? [
        {
          label: "Técnico",
          wide: true,
          value: (
            <span className={sharedStyles.detailBadges}>
              <Avatar name={technician.name} soft size={30} />
              <strong>{technician.name}</strong>
              <Badge tone={technician.isActive ? "success" : "neutral"} dot>
                {technician.isActive ? "Activo" : "Inactivo"}
              </Badge>
            </span>
          ),
        },
        { label: "Correo", value: technician.email || "—" },
        {
          label: "Especialidad",
          value: <Badge tone="primary">{technician.specialty}</Badge>,
        },
        {
          label: "Líneas autorizadas",
          wide: true,
          value:
            technician.lineNames.length > 0 ? (
              <span className={sharedStyles.detailChips}>
                {technician.lineNames.map((name) => (
                  <span key={name}>{name}</span>
                ))}
              </span>
            ) : (
              "Sin líneas autorizadas"
            ),
        },
        {
          label:
            technician.authorizations.length > 0
              ? "Permisos por línea"
              : "Permisos",
          wide: technician.authorizations.length > 0,
          value:
            technician.authorizations.length > 0 ? (
              <ul
                style={{
                  listStyle: "none",
                  margin: 0,
                  padding: 0,
                  display: "grid",
                  gap: 6,
                }}
              >
                {technician.authorizations.map((authorization) => (
                  <li
                    key={authorization.lineId}
                    className={sharedStyles.detailBadges}
                  >
                    <strong>{authorization.lineName}</strong>
                    {authorization.canGenerate ? (
                      <Badge tone="success">Puede generar</Badge>
                    ) : null}
                    {authorization.canValidate ? (
                      <Badge tone="info">Puede validar</Badge>
                    ) : null}
                    {!authorization.canGenerate &&
                    !authorization.canValidate ? (
                      <Badge tone="neutral">Sin permisos</Badge>
                    ) : null}
                  </li>
                ))}
              </ul>
            ) : (
              <span className={sharedStyles.detailBadges}>
                {technician.canGenerate ? (
                  <Badge tone="success">Puede generar</Badge>
                ) : null}
                {technician.canValidate ? (
                  <Badge tone="info">Puede validar</Badge>
                ) : null}
                {!technician.canGenerate && !technician.canValidate ? (
                  <Badge tone="neutral">Sin permisos</Badge>
                ) : null}
              </span>
            ),
        },
        {
          label: "Planes activos",
          value: technician.activePlans ?? "—",
        },
        {
          label: "Tareas creadas",
          value: technician.createdTasks ?? "—",
        },
        { label: "Identificador", value: technician.id },
      ]
    : [];

  return (
    <DetailModal
      open={Boolean(technicianId)}
      onClose={onClose}
      title={technician?.name ?? "Detalle del técnico"}
      description="Información del técnico, especialidad y autorizaciones."
      loading={query.isPending}
      loadingLabel="Cargando detalle del técnico…"
      error={query.isError}
      errorMessage="No fue posible obtener el detalle del técnico."
      onRetry={() => void query.refetch()}
    >
      <DetailList items={items} />
    </DetailModal>
  );
}
