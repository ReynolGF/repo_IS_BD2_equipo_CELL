import { Link } from "@tanstack/react-router";
import {
  AlertTriangle,
  Download,
  FilterX,
  Loader2,
  Plus,
  ShieldAlert,
  Sparkles,
  Wrench,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";

import {
  CriticalityBadge,
  TaskTypeBadge,
} from "#/shared/components/DomainBadge";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { SearchInput } from "#/shared/components/SearchInput";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDate, formatNumber } from "#/shared/utils";
import type { Task } from "../../domain/models/entities/Task";
import { useTasks } from "../hooks/useTasks";
import { TaskFormModal } from "../components/TaskFormModal";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/tasks.module.css";

export function TasksPage() {
  const { data, isPending, isError, isSuccess, isFetching, refetch } =
    useTasks();
  const [modalOpen, setModalOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [type, setType] = useState("");
  const [criticality, setCriticality] = useState("");
  const [line, setLine] = useState("");

  const tasks = data ?? [];
  const lineOptions = useMemo(
    () => [
      ...new Map(tasks.map((task) => [task.lineId, task.lineName])).entries(),
    ],
    [tasks],
  );
  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    return tasks.filter((task) => {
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
  }, [tasks, query, type, criticality, line]);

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
          <small>{task.lineName}</small>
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
        <span className={styles.usageCell}>
          {task.usageCount ?? "No disponible"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Creada",
      accessor: (task) => task.createdAt,
      sortable: true,
      render: (task) =>
        task.createdAt
          ? formatDate(task.createdAt)
          : "No brindada por el backend",
    },
    {
      key: "duplicate",
      header: "Duplicidad",
      accessor: () => null,
      render: () => (
        <span className="hint">No brindada por el backend</span>
      ),
    },
  ];

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Catálogo de tareas de mantenimiento"
        subtitle={`${filtered.length} tareas visibles`}
        filters={[
          type ? `Tipo: ${type}` : "",
          criticality ? `Criticidad: ${criticality}` : "",
          line
            ? `Línea: ${lineOptions.find(([id]) => id === line)?.[1] ?? line}`
            : "",
          query ? `Búsqueda: ${query}` : "",
        ].filter(Boolean)}
      />
      <PageHeader
        eyebrow="Catálogo de tareas"
        title="Tareas disponibles para generar planes"
        description="Clasifica por sistema/equipo, tipo y criticidad. El sistema advierte coincidencias antes de crear registros duplicados."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={16} aria-hidden="true" />}
              onClick={() => void 0}
              data-print-hide
            >
              Exportar PDF
            </Button>

            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={() => setModalOpen(true)}
              data-print-hide
            >
              Nueva tarea
            </Button>
          </>
        }
      />

      <div className={styles.statsRow}>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <Wrench size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{formatNumber(tasks.length)}</strong>
            <span>Tareas en catálogo</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statDanger}`}>
            <ShieldAlert size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{highCriticality}</strong>
            <span>Criticidad alta</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={`${styles.statIcon} ${styles.statAccent}`}>
            <Sparkles size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{predictive}</strong>
            <span>Tareas predictivas</span>
          </div>
        </div>
        <div className={styles.stat}>
          <span className={styles.statIcon}>
            <AlertTriangle size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{coveredEquipment}</strong>
            <span>Equipos cubiertos</span>
          </div>
        </div>
      </div>

      {isPending ? <LoadingState label="Cargando tareas…" /> : null}
      {isError ? (
        <ErrorState
          message="No fue posible cargar el catálogo de tareas."
          onRetry={() => void refetch()}
        />
      ) : null}

      {isSuccess ? (
        <>
          <div className={sharedStyles.toolbar} data-print-hide>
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
                  La tarea creada por un técnico conserva autoría para los
                  reportes.
                </p>
              </div>
              <Link to="/lines" className={styles.helperLink} data-print-hide>
                Ver líneas
              </Link>
            </div>
            <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
              <DataTable
                rows={filtered}
                columns={columns}
                getRowId={(task) => task.id}
                caption="Tareas de mantenimiento registradas"
                initialSort={{ key: "createdAt", direction: "desc" }}
                emptyMessage="No hay tareas que coincidan. Ajusta la búsqueda o crea una nueva tarea."
              />
            </div>
          </section>

          <Note>
            La definición de «tarea duplicada» (texto normalizado, equipo, tipo,
            código) está pendiente. En esta demo se comparan título normalizado
            y equipo, y el servidor mantiene la decisión final. El administrador
            debe poder resolver falsos positivos cuando la política esté
            aprobada.
          </Note>
        </>
      ) : null}

      <div className="print-only">
        <PrintFooter />
      </div>

      <TaskFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
