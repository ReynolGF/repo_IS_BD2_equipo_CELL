/**
 * Página `/tasks`: tabla de tareas con búsqueda, filtros por tipo/criticidad/línea, indicadores, detalle y acciones de edición/eliminación solo para tareas propias del técnico.
 */

import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  FilterX,
  Loader2,
  Pencil,
  Plus,
  ShieldAlert,
  Sparkles,
  Trash2,
  Wrench,
} from "lucide-react";
import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ConfirmDialog } from "#/shared/components/ConfirmDialog";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { CriticalityBadge, TaskTypeBadge } from "#/shared/components/DomainBadge";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { RowActionButton, RowActions } from "#/shared/components/RowActions";
import { SearchInput } from "#/shared/components/SearchInput";
import { StatsRow } from "#/shared/components/StatsRow";
import { useCrudDialogs } from "#/app/hooks/useCrudDialogs";
import { formatNumber } from "#/shared/utils/formatNumber";
import type { Task } from "../../domain/models/entities/Task";
import { TaskDetailModal } from "../components/TaskDetailModal";
import { TaskFormModal } from "../components/TaskFormModal";
import { useDeleteTask, useTasks } from "../hooks/taskHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/tasks.module.css";

/**
 * Página del catálogo de tareas.
 *
 * Usa `useTasks` y `DataTable`; muestra acciones de editar/eliminar solo si el usuario tiene `tasks.edit`/`tasks.delete` y la tarea fue creada por su `technicianId`. Los filtros son locales sobre la lista cargada.
 */
export function TasksPage() {
  const {
    data,
    isPending,
    isError,
    isSuccess,
    isFetching,
    refetch,
  } = useTasks();
  const { user, hasPermission } = useAuthorization();
  const canCreate = hasPermission("tasks.create");
  const canEdit = hasPermission("tasks.edit");
  const canDelete = hasPermission("tasks.delete");
  const canManage = canEdit || canDelete;
  const ownTechnicianId = user?.technicianId;
  const deleteTask = useDeleteTask();
  const dialogs = useCrudDialogs<Task>({
    remove: deleteTask.mutateAsync,
    successToast: () => ({
      title: "Tarea eliminada",
      description: "La tarea se eliminó del catálogo.",
    }),
  });
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [criticality, setCriticality] = useState("");
  const [line, setLine] = useState("");

  const tasks = data ?? [];
  const lineOptions = [
    ...new Map(tasks.map((task) => [task.lineId, task.lineName])).entries(),
  ];
  const search = query.trim().toLowerCase();
  const filtered = tasks.filter((task) => {
    const matchesSearch =
      !search ||
      [
        task.title ?? task.description,
        task.description,
        task.systemName,
        task.lineName,
        task.createdByName,
      ]
        .join(" ")
        .toLowerCase()
        .includes(search);
    return (
      matchesSearch &&
      (!type || task.type === type) &&
      (!criticality || task.criticality === criticality) &&
      (!line || task.lineId === line)
    );
  });

  const highCriticality = tasks.filter(
    (task) => task.criticality === "high",
  ).length;
  const predictive = tasks.filter((task) => task.type === "predictive").length;
  const coveredEquipment = new Set(tasks.map((task) => task.systemId)).size;
  const hasFilters = Boolean(query || type || criticality || line);

  const columns: Column<Task>[] = [
    {
      key: "title",
      header: "Tarea",
      accessor: (task) => task.title ?? task.description,
      sortable: true,
      render: (task) => (
        <div className={styles.titleCell}>
          <strong>{task.title ?? task.description}</strong>
          {task.title ? <small>{task.description}</small> : null}
        </div>
      ),
    },
    {
      key: "equipment",
      header: "Sistema / equipo",
      accessor: (task) => task.systemName,
      sortable: true,
      render: (task) => (
        <div className={styles.titleCell}>
          <span>{task.systemName}</span>
          {task.lineName ? <small>{task.lineName}</small> : null}
        </div>
      ),
    },
    {
      key: "type",
      header: "Tipo",
      accessor: (task) => task.type,
      sortable: true,
      render: (task) => <TaskTypeBadge type={task.type} />,
    },
    {
      key: "criticality",
      header: "Criticidad",
      accessor: (task) => task.criticality,
      sortable: true,
      render: (task) => <CriticalityBadge criticality={task.criticality} />,
    },
    {
      key: "creator",
      header: "Creador",
      accessor: (task) => task.createdByName,
      sortable: true,
    },
    {
      key: "usage",
      header: "Usos en planes",
      accessor: (task) => task.usageCount,
      sortable: true,
      align: "center",
      render: (task) => (
        <span className={styles.usageCell}>{task.usageCount ?? 0}</span>
      ),
    },
    ...(canManage
      ? [
          {
            key: "actions",
            header: "Acciones",
            accessor: () => "",
            align: "center",
            render: (task: Task) => {
              const isOwn =
                ownTechnicianId !== undefined &&
                task.createdById === ownTechnicianId;
              if (!isOwn) {
                return <span className="hint">—</span>;
              }
              return (
                <RowActions>
                  {canEdit ? (
                    <RowActionButton
                      label="Editar tarea"
                      icon={<Pencil size={15} aria-hidden="true" />}
                      onClick={() => dialogs.openEdit(task)}
                    />
                  ) : null}
                  {canDelete ? (
                    <RowActionButton
                      label="Eliminar tarea"
                      tone="danger"
                      icon={<Trash2 size={15} aria-hidden="true" />}
                      onClick={() => dialogs.requestDelete(task)}
                    />
                  ) : null}
                </RowActions>
              );
            },
          } satisfies Column<Task>,
        ]
      : []),
  ];

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Catálogo de tareas"
        title="Tareas disponibles para generar planes"
        description="Clasifica por sistema/equipo, tipo y criticidad. Cada tarea conserva su creador y su uso en los planes registrados."
        actions={
          canCreate ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={dialogs.openCreate}
            >
              Nueva tarea
            </Button>
          ) : null
        }
      />

      <StatsRow
        items={[
          {
            label: "Tareas en catálogo",
            value: formatNumber(tasks.length),
            icon: <Wrench size={18} aria-hidden="true" />,
          },
          {
            label: "Criticidad alta",
            value: highCriticality,
            tone: "danger",
            icon: <ShieldAlert size={18} aria-hidden="true" />,
          },
          {
            label: "Tareas predictivas",
            value: predictive,
            tone: "accent",
            icon: <Sparkles size={18} aria-hidden="true" />,
          },
          {
            label: "Equipos cubiertos",
            value: coveredEquipment,
            icon: <AlertTriangle size={18} aria-hidden="true" />,
          },
        ]}
      />

      {isPending ? <LoadingState label="Cargando tareas…" /> : null}
      {isError ? (
        <ErrorState
          message="No fue posible cargar el catálogo de tareas."
          onRetry={() => void refetch()}
        />
      ) : null}

      {isSuccess ? (
        <>
          <div className={sharedStyles.toolbar}>
            <div className={sharedStyles.toolbarGroup}>
              <SearchInput
                value={query}
                onChange={setQuery}
                label="Buscar tareas"
                placeholder="Buscar tarea, equipo o creador…"
              />
              <select
                className="select"
                style={{ width: "auto" }}
                aria-label="Filtrar por tipo de tarea"
                value={type}
                onChange={(event) => setType(event.target.value)}
              >
                <option value="">Todos los tipos</option>
                <option value="preventive">Preventivo</option>
                <option value="corrective">Correctivo</option>
                <option value="predictive">Predictivo</option>
              </select>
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
              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="small"
                  icon={<FilterX size={14} aria-hidden="true" />}
                  onClick={() => {
                    setQuery("");
                    setType("");
                    setCriticality("");
                    setLine("");
                  }}
                >
                  Limpiar
                </Button>
              ) : null}
            </div>
            <div className={sharedStyles.toolbarGroup}>
              {isFetching ? (
                <Loader2
                  size={15}
                  className="spin"
                  aria-label="Actualizando tareas"
                />
              ) : null}
              <Badge tone="neutral">
                {filtered.length} de {tasks.length}
              </Badge>
            </div>
          </div>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>Tareas registradas</h2>
                <p className={sharedStyles.panelSubtitle}>
                  Toca una fila para ver el detalle de la tarea. La tarea creada
                  por un técnico conserva autoría para los reportes.
                </p>
              </div>
              <Link to="/lines" className={styles.helperLink}>
                Ver líneas
              </Link>
            </div>
            <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
              <DataTable
                rows={filtered}
                columns={columns}
                getRowId={(task) => task.id}
                caption="Tareas de mantenimiento registradas"
                initialSort={{ key: "title", direction: "asc" }}
                emptyMessage="No hay tareas que coincidan. Ajusta la búsqueda o crea una nueva tarea."
                onRowClick={(task) => dialogs.openDetail(task.id)}
              />
            </div>
          </section>

          <Note>
            La columna «Usos en planes» cuenta en cuántos planes registrados
            aparece cada tarea. Cada técnico puede editar o eliminar únicamente
            las tareas que él creó, y solo se eliminan si no forman parte de un
            plan.
          </Note>
        </>
      ) : null}

      <TaskDetailModal
        taskId={dialogs.detailId}
        onClose={dialogs.closeDetail}
      />
      <TaskFormModal
        open={dialogs.formOpen}
        task={dialogs.editingItem}
        onClose={dialogs.closeForm}
      />
      <ConfirmDialog
        open={Boolean(dialogs.deletingItem)}
        title="Eliminar tarea"
        description={
          dialogs.deletingItem
            ? `¿Eliminar la tarea "${dialogs.deletingItem.description}"?`
            : "¿Eliminar la tarea seleccionada?"
        }
        note="Solo puedes eliminar tareas que tú creaste y que no formen parte de ningún plan."
        loading={dialogs.isDeleting}
        error={dialogs.deleteError}
        onConfirm={() => void dialogs.confirmDelete()}
        onClose={dialogs.closeDelete}
      />
    </div>
  );
}
