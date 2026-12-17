/**
 * Tarjeta de equipo con nombre, línea, estado, criticidad, frescura del estado, enlace a sensores y acciones de edición/eliminación.
 */

import { Link } from "@tanstack/react-router";
import { ArrowUpRight, Pencil, ShieldAlert, Trash2 } from "lucide-react";
import {
  CriticalityBadge,
  EquipmentStatusBadge,
} from "#/shared/components/DomainBadge";
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import { formatRelative } from "#/shared/utils/formatRelative";
import type { System } from "../../domain/models/System";
import styles from "../styles/systems.module.css";

interface SystemCardProps {
  system: System;
  canViewSensors: boolean;
  canManage: boolean;
  onOpenDetail: (systemId: string) => void;
  onEdit: (system: System) => void;
  onDelete: (system: System) => void;
}

/**
 * Tarjeta interactiva de equipo.
 *
 * @param props - `system`, `canViewSensors`, `canManage`, `onOpenDetail`, `onEdit` y `onDelete`.
 * El clic/teclado abre el detalle; el enlace a sensores detiene la propagación.
 */
export function SystemCard({
  system,
  canViewSensors,
  canManage,
  onOpenDetail,
  onEdit,
  onDelete,
}: SystemCardProps) {
  return (
    <article
      role="button"
      tabIndex={0}
      aria-label={`Ver detalle de ${system.name}`}
      className={[
        styles.equipmentCard,
        system.status === "in-risk" ? styles.cardWarning : undefined,
        system.status === "stoped" ? styles.cardDanger : undefined,
      ]
        .filter(Boolean)
        .join(" ")}
      onClick={() => onOpenDetail(system.id)}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) return;
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onOpenDetail(system.id);
        }
      }}
    >
      <header className={styles.cardHeader}>
        <div>
          <h2>{system.name}</h2>
          <p>{system.lineName}</p>
        </div>
        <EquipmentStatusBadge status={system.status} />
      </header>

      {system.criticality !== null ? (
        <div className={styles.cardMeta}>
          <span>
            <ShieldAlert size={13} aria-hidden="true" /> Criticidad
          </span>
          <CriticalityBadge criticality={system.criticality} />
        </div>
      ) : null}

      <div className={styles.freshness}>
        <span className={styles.pulseDot} aria-hidden="true" />
        Estado actualizado {formatRelative(system.statusUpdatedAt)}
      </div>

      {canViewSensors || canManage ? (
        <div className={styles.cardFooter}>
          {canViewSensors ? (
            <Link
              to="/sensors"
              search={{
                system: system.id,
                line: "",
                range: "24h",
                metric: "vibration",
              }}
              className={styles.sensorLink}
              onClick={(event) => event.stopPropagation()}
            >
              Ver lecturas de sensores
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          ) : null}
          {canManage ? (
            <RowActions className={styles.cardActions}>
              <RowActionButton
                label="Editar equipo"
                icon={<Pencil size={15} aria-hidden="true" />}
                onClick={() => onEdit(system)}
              />
              <RowActionButton
                label="Eliminar equipo"
                tone="danger"
                icon={<Trash2 size={15} aria-hidden="true" />}
                onClick={() => onDelete(system)}
              />
            </RowActions>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}
