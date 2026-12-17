/**
 * Página `/lines`: catálogo de líneas en tarjetas con búsqueda local, indicadores, detalle, alta/edición y eliminación (solo con `lines.manage`).
 */

import {
  Factory,
  Gauge,
  Layers3,
  Pencil,
  Plus,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { canAccessLine } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ConfirmDialog } from "#/shared/components/ConfirmDialog";
import { EquipmentStatusBadge } from "#/shared/components/DomainBadge";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { useCrudDialogs } from "#/app/hooks/useCrudDialogs";
import type { Line } from "../../domain/models/Line";
import { LineDetailModal } from "../components/LineDetailModal";
import { LineFormModal } from "../components/LineFormModal";
import { useDeleteLine, useLines } from "../hooks/lineHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/lines.module.css";

/**
 * Página de líneas de producción.
 *
 * Filtra las líneas por `canAccessLine` según la sesión, realiza búsqueda local por nombre/proceso/equipo, muestra métricas agregadas y usa `useCrudDialogs` para los modales. La eliminación solo se ofrece con permiso `lines.manage` y el backend rechaza (409) si hay dependencias.
 */
export function LinesPage() {
  const linesQuery = useLines();
  const { user, can, hasPermission } = useAuthorization();
  const canManage = hasPermission("lines.manage");
  const deleteLine = useDeleteLine();
  const dialogs = useCrudDialogs<Line>({
    remove: deleteLine.mutateAsync,
    successToast: (line) => ({
      title: "Línea eliminada",
      description: `${line.name} se eliminó correctamente.`,
    }),
  });
  const [query, setQuery] = useState("");

  const lines = (linesQuery.data ?? []).filter(
    (line) => !user || can(canAccessLine(line.id)),
  );
  const search = query.trim().toLowerCase();
  const filtered = search
    ? lines.filter((line) =>
        [line.name, line.process, ...line.equipment.map((item) => item.name)]
          .join(" ")
          .toLowerCase()
          .includes(search),
      )
    : lines;

  const equipmentCount = lines.reduce(
    (sum, line) => sum + line.equipmentCount,
    0,
  );
  const atRisk = lines.reduce((sum, line) => sum + line.atRiskCount, 0);
  const activePlans = lines.reduce((sum, line) => sum + line.activePlans, 0);

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Líneas de producción"
        title="Cada línea, su proceso y sus equipos"
        description="Consulta la cobertura de sistemas/equipos y el avance de los planes activos. Toca una tarjeta para ver el detalle de la línea."
        actions={
          canManage ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={dialogs.openCreate}
            >
              Nueva línea
            </Button>
          ) : null
        }
      />

      <StatsRow
        items={[
          {
            label: "Líneas monitoreadas",
            value: lines.length,
            icon: <Factory size={18} aria-hidden="true" />,
          },
          {
            label: "Sistemas y equipos",
            value: equipmentCount,
            icon: <Layers3 size={18} aria-hidden="true" />,
          },
          {
            label: "Requieren atención",
            value: atRisk,
            tone: "danger",
            icon: <TriangleAlert size={18} aria-hidden="true" />,
          },
          {
            label: "Planes activos",
            value: activePlans,
            icon: <Gauge size={18} aria-hidden="true" />,
          },
        ]}
      />

      <div className={sharedStyles.toolbar}>
        <SearchInput
          value={query}
          onChange={setQuery}
          label="Buscar líneas o equipos"
          placeholder="Buscar línea, proceso o equipo."
        />
        <Badge tone="neutral">
          {filtered.length} de {lines.length} líneas
        </Badge>
      </div>

      {linesQuery.isPending ? <LoadingState label="Cargando líneas." /> : null}
      {linesQuery.isError ? (
        <ErrorState
          message="No fue posible cargar las líneas de producción."
          onRetry={() => void linesQuery.refetch()}
        />
      ) : null}

      {linesQuery.isSuccess ? (
        filtered.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>
                Sin líneas para esa búsqueda
              </p>
              <p className={sharedStyles.emptyText}>
                Prueba con el nombre del proceso o de un equipo.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.lineGrid}>
            {filtered.map((line) => (
              <article
                key={line.id}
                role="button"
                tabIndex={0}
                aria-label={`Ver detalle de ${line.name}`}
                className={styles.lineCard}
                onClick={() => dialogs.openDetail(line.id)}
                onKeyDown={(event) => {
                  if (event.target !== event.currentTarget) return;
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    dialogs.openDetail(line.id);
                  }
                }}
              >
                <header className={styles.lineHeader}>
                  <span className={styles.lineIcon}>
                    <Factory size={20} aria-hidden="true" />
                  </span>
                  <div>
                    <h2>{line.name}</h2>
                    <p>{line.process}</p>
                  </div>
                  <Badge
                    tone={line.atRiskCount > 0 ? "warning" : "success"}
                    dot
                  >
                    {line.atRiskCount > 0
                      ? `${line.atRiskCount} en riesgo`
                      : "Estable"}
                  </Badge>
                </header>

                <div className={styles.lineMetrics}>
                  <div>
                    <strong>{line.equipmentCount}</strong>
                    <span>Sistemas/equipos</span>
                  </div>
                  <div>
                    <strong>{line.activePlans}</strong>
                    <span>Planes activos</span>
                  </div>
                  <div>
                    <strong>{line.compliance}%</strong>
                    <span>Cumplimiento</span>
                  </div>
                </div>

                <div className={styles.complianceRow}>
                  <span>Avance de tareas ejecutadas</span>
                  <strong>{line.compliance}%</strong>
                </div>
                <ProgressBar
                  value={line.compliance}
                  tone={line.compliance >= 80 ? "success" : "warning"}
                  label={`Cumplimiento de ${line.name}`}
                />
                {canManage ? (
                  <div className={styles.cardActions}>
                    <RowActions>
                      <RowActionButton
                        label="Editar línea"
                        icon={<Pencil size={15} aria-hidden="true" />}
                        onClick={() => dialogs.openEdit(line)}
                      />
                      <RowActionButton
                        label="Eliminar línea"
                        tone="danger"
                        icon={<Trash2 size={15} aria-hidden="true" />}
                        onClick={() => dialogs.requestDelete(line)}
                      />
                    </RowActions>
                  </div>
                ) : null}
                <div className={styles.equipmentBlock}>
                  <p className={styles.equipmentTitle}>Equipos cubiertos</p>
                  <ul className={styles.equipmentList}>
                    {line.equipment.map((system) => (
                      <li key={system.id}>
                        <span>{system.name}</span>
                        <EquipmentStatusBadge status={system.status} />
                      </li>
                    ))}
                  </ul>
                </div>
              </article>
            ))}
          </div>
        )
      ) : null}

      <Note>
        El identificador y el proceso productivo se muestran cuando el servicio
        los devuelve. Las líneas autorizadas para generar o validar se obtienen
        de la sesión y del backend, no de esta tarjeta.
      </Note>

      <LineDetailModal
        lineId={dialogs.detailId}
        onClose={dialogs.closeDetail}
      />
      <LineFormModal
        open={dialogs.formOpen}
        line={dialogs.editingItem}
        onClose={dialogs.closeForm}
      />
      <ConfirmDialog
        open={Boolean(dialogs.deletingItem)}
        title="Eliminar línea de producción"
        description={
          dialogs.deletingItem
            ? `¿Eliminar la línea "${dialogs.deletingItem.name}"?`
            : "¿Eliminar la línea seleccionada?"
        }
        note="Solo se puede eliminar una línea sin equipos, autorizaciones, operarios ni planes asociados."
        loading={dialogs.isDeleting}
        error={dialogs.deleteError}
        onConfirm={() => void dialogs.confirmDelete()}
        onClose={dialogs.closeDelete}
      />
    </div>
  );
}
