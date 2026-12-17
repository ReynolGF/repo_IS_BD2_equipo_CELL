/**
 * Página `/systems`: catálogo de equipos en tarjetas con filtros locales (texto, línea, estado y criticidad), indicadores, detalle y CRUD para administradores.
 */

import {
  Activity,
  Boxes,
  FilterX,
  Plus,
  ShieldAlert,
  TriangleAlert,
} from "lucide-react";
import { useState } from "react";
import { canReadSensorCriticality } from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ConfirmDialog } from "#/shared/components/ConfirmDialog";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { useCrudDialogs } from "#/app/hooks/useCrudDialogs";
import type { System } from "../../domain/models/System";
import { SystemCard } from "../components/SystemCard";
import { SystemDetailModal } from "../components/SystemDetailModal";
import { SystemFormModal } from "../components/SystemFormModal";
import { useDeleteSystem, useSystems } from "../hooks/systemHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/systems.module.css";

/** Pares (id, nombre) de líneas del equipo, incluyendo la línea primaria si no está en `lineIds`. */
function systemLinePairs(system: System): Array<readonly [string, string]> {
  const pairs: Array<readonly [string, string]> = system.lineIds.map(
    (id, index) => [id, system.lineNames[index] ?? id] as const,
  );
  if (system.lineId && !pairs.some(([id]) => id === system.lineId)) {
    pairs.push([system.lineId, system.lineName] as const);
  }
  return pairs;
}

/**
 * Página de sistemas y equipos.
 *
 * Solo solicita criticidad y lecturas de sensores si el usuario cumple `canReadSensorCriticality`
 * (técnico, jefe o administrador; el backend deniega lecturas al operario). Los filtros y métricas
 * se calculan en el cliente sobre la lista de `/equipment?limit=200`. Ofrece alta/edición/baja con
 * `systems.manage`.
 */
export function SystemsPage() {
  const { can, hasPermission } = useAuthorization();
  // El operario no puede consultar lecturas de sensores: no se pide la criticidad.
  const canReadCriticality = can(canReadSensorCriticality);
  const canManage = hasPermission("systems.manage");
  const canViewSensors = canReadCriticality;
  const systemsQuery = useSystems(true, canReadCriticality);
  const deleteSystem = useDeleteSystem();
  const dialogs = useCrudDialogs<System>({
    remove: deleteSystem.mutateAsync,
    successToast: (system) => ({
      title: "Sistema eliminado",
      description: `${system.name} se eliminó correctamente.`,
    }),
  });
  const [query, setQuery] = useState("");
  const [line, setLine] = useState("");
  const [status, setStatus] = useState("");
  const [criticality, setCriticality] = useState("");

  const systems = systemsQuery.data ?? [];
  const lineOptions = [
    ...new Map(systems.flatMap((item) => systemLinePairs(item))).entries(),
  ];
  const hasCriticality =
    canReadCriticality && systems.some((item) => item.criticality !== null);

  const search = query.trim().toLowerCase();
  const filtered = systems.filter((item) => {
    const matchesSearch =
      !search ||
      [item.name, ...item.lineNames, item.lineName]
        .join(" ")
        .toLowerCase()
        .includes(search);
    return (
      matchesSearch &&
      (!line || systemLinePairs(item).some(([id]) => id === line)) &&
      (!status || item.status === status) &&
      (!criticality || item.criticality === criticality)
    );
  });

  const atRisk = systems.filter((item) => item.status === "in-risk").length;
  const stopped = systems.filter((item) => item.status === "stoped").length;
  const highCriticality = systems.filter(
    (item) => item.criticality === "high",
  ).length;
  const hasFilters = Boolean(query || line || status || criticality);

  const stats = [
    {
      label: "Sistemas y equipos",
      value: systems.length,
      icon: <Boxes size={18} aria-hidden="true" />,
    },
    {
      label: "En riesgo",
      value: atRisk,
      tone: "warning" as const,
      icon: <TriangleAlert size={18} aria-hidden="true" />,
    },
    {
      label: "Detenidos",
      value: stopped,
      tone: "danger" as const,
      icon: <Activity size={18} aria-hidden="true" />,
    },
    ...(hasCriticality
      ? [
          {
            label: "Criticidad alta",
            value: highCriticality,
            icon: <ShieldAlert size={18} aria-hidden="true" />,
          },
        ]
      : []),
  ];

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Sistemas y equipos"
        title="El estado operativo de cada elemento"
        description={
          canReadCriticality
            ? "Tarjetas por sistema/equipo con línea, criticidad y frescura del estado. Toca una tarjeta para ver su detalle o abre las lecturas de sensores acotadas al equipo."
            : "Tarjetas por sistema/equipo con línea, estado operativo y frescura del estado. Toca una tarjeta para ver su detalle."
        }
        actions={
          canManage ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={dialogs.openCreate}
            >
              Nuevo sistema
            </Button>
          ) : null
        }
      />

      <StatsRow items={stats} columns={hasCriticality ? 4 : 3} />

      <div className={sharedStyles.toolbar}>
        <div className={sharedStyles.toolbarGroup}>
          <SearchInput
            value={query}
            onChange={setQuery}
            label="Buscar equipos"
            placeholder="Buscar por nombre, código o línea…"
          />
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por línea"
            value={line}
            onChange={(event) => setLine(event.target.value)}
          >
            <option value="">Todas las líneas</option>
            {lineOptions.map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
          <select
            className="select"
            style={{ width: "auto" }}
            aria-label="Filtrar por estado operativo"
            value={status}
            onChange={(event) => setStatus(event.target.value)}
          >
            <option value="">Todos los estados</option>
            <option value="operative">Operativo</option>
            <option value="in-risk">En riesgo</option>
            <option value="stoped">Detenido</option>
          </select>
          {hasCriticality ? (
            <select
              className="select"
              style={{ width: "auto" }}
              aria-label="Filtrar por criticidad"
              value={criticality}
              onChange={(event) => setCriticality(event.target.value)}
            >
              <option value="">Toda criticidad</option>
              <option value="high">Alta</option>
              <option value="medium">Media</option>
              <option value="low">Baja</option>
            </select>
          ) : null}
          {hasFilters ? (
            <Button
              variant="ghost"
              size="small"
              icon={<FilterX size={14} aria-hidden="true" />}
              onClick={() => {
                setQuery("");
                setLine("");
                setStatus("");
                setCriticality("");
              }}
            >
              Limpiar
            </Button>
          ) : null}
        </div>
        <Badge tone="neutral">
          {filtered.length} de {systems.length}
        </Badge>
      </div>

      {systemsQuery.isPending ? (
        <LoadingState label="Cargando equipos…" />
      ) : null}
      {systemsQuery.isError ? (
        <ErrorState
          message="No fue posible cargar los sistemas y equipos."
          onRetry={() => void systemsQuery.refetch()}
        />
      ) : null}

      {systemsQuery.isSuccess ? (
        filtered.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>
                Sin equipos para esos filtros
              </p>
              <p className={sharedStyles.emptyText}>
                Limpia los filtros o busca otro nombre de equipo.
              </p>
            </div>
          </div>
        ) : (
          <div className={styles.equipmentGrid}>
            {filtered.map((item) => (
              <SystemCard
                key={item.id}
                system={item}
                canViewSensors={canViewSensors}
                canManage={canManage}
                onOpenDetail={dialogs.openDetail}
                onEdit={dialogs.openEdit}
                onDelete={dialogs.requestDelete}
              />
            ))}
          </div>
        )
      ) : null}

      <Note>
        La definición, la fuente y la latencia objetivo del estado operativo
        están pendientes. En la demo se muestra la hora de frescura suministrada
        por el servicio; la UI no la calcula como estado oficial.
      </Note>

      <SystemDetailModal
        systemId={dialogs.detailId}
        onClose={dialogs.closeDetail}
      />
      <SystemFormModal
        open={dialogs.formOpen}
        system={dialogs.editingItem}
        onClose={dialogs.closeForm}
      />
      <ConfirmDialog
        open={Boolean(dialogs.deletingItem)}
        title="Eliminar sistema o equipo"
        description={
          dialogs.deletingItem
            ? `¿Eliminar "${dialogs.deletingItem.name}"?`
            : "¿Eliminar el sistema seleccionado?"
        }
        note="Solo se puede eliminar un equipo que no esté asociado a ninguna línea ni tenga tareas. Si está asociado, edítalo primero y elige «Sin línea asignada»."
        loading={dialogs.isDeleting}
        error={dialogs.deleteError}
        onConfirm={() => void dialogs.confirmDelete()}
        onClose={dialogs.closeDelete}
      />
    </div>
  );
}
