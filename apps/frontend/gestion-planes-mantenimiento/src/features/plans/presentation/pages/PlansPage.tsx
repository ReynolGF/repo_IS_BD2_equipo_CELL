import { Link, useNavigate } from "@tanstack/react-router";
import {
  Download,
  FilterX,
  LayoutGrid,
  Loader2,
  Plus,
  Table2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { useAuthorization } from "#/features/auth";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { SearchInput } from "#/shared/components/SearchInput";
import { Segmented } from "#/shared/components/Segmented";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan, PlanStatus } from "../../domain/entities/plan";
import { PLAN_STATUS_LABELS } from "../../domain/entities/plan";
import { usePlans } from "../hooks/usePlans";
import { GeneratePlanModal } from "../components/GeneratePlanModal";
import { PlanCard } from "../components/PlanCard";
import { PlanStatusBadge } from "../components/PlanStatusBadge";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../../styles/planes.module.css";

export interface PlansSearch {
  view: "board" | "table";
  q: string;
  status: string;
  line: string;
}

interface PlanesPageProps {
  search: PlansSearch;
  onSearchChange: (patch: Partial<PlansSearch>) => void;
}

const boardStatuses: PlanStatus[] = [
  "borrador",
  "pendiente-revision",
  "rechazado",
  "aprobado",
  "asignado",
  "en-ejecucion",
  "completado",
];

const statusAccent: Record<PlanStatus, string> = {
  borrador: "var(--text-muted)",
  "pendiente-revision": "var(--warning)",
  rechazado: "var(--danger)",
  aprobado: "var(--success)",
  asignado: "var(--info)",
  "en-ejecucion": "var(--primary)",
  completado: "var(--success)",
};

export function PlansPage({ search, onSearchChange }: PlanesPageProps) {
  const plansQuery = usePlans();
  const { hasPermission } = useAuthorization();
  const navigate = useNavigate();
  const [generateOpen, setGenerateOpen] = useState(false);

  const plans = plansQuery.data ?? [];
  const lineOptions = useMemo(
    () => [
      ...new Map(plans.map((plan) => [plan.lineId, plan.lineName])).entries(),
    ],
    [plans],
  );

  const filtered = useMemo(() => {
    const query = search.q.trim().toLowerCase();
    return plans.filter((plan) => {
      const matchesQuery =
        !query ||
        [plan.code, plan.lineName, plan.createdByName]
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesStatus = !search.status || plan.status === search.status;
      const matchesLine = !search.line || plan.lineId === search.line;
      return matchesQuery && matchesStatus && matchesLine;
    });
  }, [plans, search]);

  const hasFilters = Boolean(search.q || search.status || search.line);
  const planningLines = lineOptions.length;

  const columns: Column<Plan>[] = [
    {
      key: "code",
      header: "Plan",
      accessor: (plan) => plan.code,
      sortable: true,
      render: (plan) => (
        <Link
          to="/plans/$planId"
          params={{ planId: plan.id }}
          className={styles.tableLink}
        >
          <strong>{plan.code}</strong>
          <small>{plan.lineName}</small>
        </Link>
      ),
    },
    {
      key: "creator",
      header: "Creador",
      accessor: (plan) => plan.createdByName,
      sortable: true,
    },
    {
      key: "createdAt",
      header: "Creación",
      accessor: (plan) => plan.createdAt,
      sortable: true,
      render: (plan) => formatDate(plan.createdAt),
    },
    {
      key: "tasks",
      header: "Tareas",
      accessor: (plan) => plan.tasks.length,
      sortable: true,
      align: "center",
    },
    {
      key: "coverage",
      header: "Cobertura",
      accessor: (plan) => plan.parameters.systemCoverage,
      sortable: true,
      align: "center",
      render: (plan) => `${plan.parameters.systemCoverage}%`,
    },
    {
      key: "mix",
      header: "Mezcla P/C/Pd",
      accessor: (plan) =>
        plan.parameters.preventiveShare + plan.parameters.correctiveShare,
      render: (plan) => (
        <span className={styles.mixCell}>
          {plan.parameters.preventiveShare}/{plan.parameters.correctiveShare}/
          {plan.parameters.predictiveShare}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Avance",
      accessor: (plan) => plan.progress,
      sortable: true,
      width: "150px",
      render: (plan) => (
        <div className={styles.progressCell}>
          <ProgressBar value={plan.progress} label={`Avance de ${plan.code}`} />
          <span>{plan.progress}%</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Estado",
      accessor: (plan) => plan.status,
      sortable: true,
      render: (plan) => <PlanStatusBadge status={plan.status} />,
    },
    {
      key: "actions",
      header: "",
      accessor: () => "",
      align: "right",
      render: (plan) => (
        <Link
          to="/plans/$planId"
          params={{ planId: plan.id }}
          className={styles.tableAction}
        >
          Ver plan
        </Link>
      ),
    },
  ];

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Planes de mantenimiento"
        subtitle={`${filtered.length} planes visibles`}
        filters={[
          search.status
            ? `Estado: ${PLAN_STATUS_LABELS[search.status as PlanStatus] ?? search.status}`
            : "",
          search.line
            ? `Línea: ${lineOptions.find(([id]) => id === search.line)?.[1] ?? search.line}`
            : "",
          search.q ? `Búsqueda: ${search.q}` : "",
        ].filter(Boolean)}
      />
      <PageHeader
        eyebrow="Planes de mantenimiento"
        title="Genera, revisa y asigna con trazabilidad"
        description="El estado del plan, sus parámetros y las observaciones de revisión permanecen visibles para cada actor autorizado."
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={16} aria-hidden="true" />}
              data-print-hide
            >
              Exportar PDF
            </Button>
            {hasPermission("plans.generate") ? (
              <Button
                icon={<Plus size={16} aria-hidden="true" />}
                onClick={() => setGenerateOpen(true)}
                data-print-hide
              >
                Generar plan
              </Button>
            ) : null}
          </>
        }
      />

      {plansQuery.isPending ? <LoadingState label="Cargando planes…" /> : null}
      {plansQuery.isError ? (
        <ErrorState
          message="No fue posible recuperar los planes. Revisa la conexión e inténtalo de nuevo."
          onRetry={() => void plansQuery.refetch()}
        />
      ) : null}

      {plansQuery.isSuccess ? (
        <>
          <div className={sharedStyles.toolbar} data-print-hide>
            <div className={sharedStyles.toolbarGroup}>
              <SearchInput
                value={search.q}
                onChange={(value) => onSearchChange({ q: value })}
                label="Buscar planes por código, línea o creador"
                placeholder="Buscar por código, línea o creador…"
              />
              <select
                className="select"
                style={{ width: "auto" }}
                aria-label="Filtrar por línea"
                value={search.line}
                onChange={(event) =>
                  onSearchChange({ line: event.target.value })
                }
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
                aria-label="Filtrar por estado"
                value={search.status}
                onChange={(event) =>
                  onSearchChange({ status: event.target.value })
                }
              >
                <option value="">Todos los estados</option>
                {boardStatuses.map((status) => (
                  <option key={status} value={status}>
                    {PLAN_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              {hasFilters ? (
                <Button
                  variant="ghost"
                  size="small"
                  icon={<FilterX size={14} aria-hidden="true" />}
                  onClick={() =>
                    onSearchChange({ q: "", status: "", line: "" })
                  }
                >
                  Limpiar
                </Button>
              ) : null}
            </div>

            <div className={sharedStyles.toolbarGroup}>
              <Badge tone="neutral">
                {filtered.length} de {plans.length} planes
              </Badge>
              <Segmented
                value={search.view}
                label="Vista de planes"
                onChange={(view) => onSearchChange({ view })}
                options={[
                  {
                    value: "board",
                    label: "Tablero",
                    icon: <LayoutGrid size={14} />,
                  },
                  {
                    value: "table",
                    label: "Tabla",
                    icon: <Table2 size={14} />,
                  },
                ]}
              />
            </div>
          </div>

          <Note>
            Los estados y la categoría del tablero son una propuesta de
            demostración. La definición definitiva del ciclo de vida y de la
            regla de asignación está pendiente de validación con el dominio.
          </Note>

          {filtered.length === 0 ? (
            <div className={sharedStyles.panel}>
              <div className={sharedStyles.emptyState}>
                <p className={sharedStyles.emptyTitle}>Sin resultados</p>
                <p className={sharedStyles.emptyText}>
                  Ningún plan coincide con los filtros actuales. Límpialos para
                  ver todos los planes a los que tienes acceso.
                </p>
                <Button
                  variant="secondary"
                  onClick={() =>
                    onSearchChange({ q: "", status: "", line: "" })
                  }
                >
                  Limpiar filtros
                </Button>
              </div>
            </div>
          ) : search.view === "table" ? (
            <section className={sharedStyles.panel} data-print-hide>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>Todos los planes</h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Ordena por cualquier columna. El alcance depende de tu rol y
                    líneas autorizadas.
                  </p>
                </div>
                {plansQuery.isFetching ? (
                  <Loader2
                    size={16}
                    className="spin"
                    aria-label="Actualizando planes"
                  />
                ) : null}
              </div>
              <div
                className={sharedStyles.panelBody}
                style={{ paddingTop: 12 }}
              >
                <DataTable
                  rows={filtered}
                  columns={columns}
                  getRowId={(plan) => plan.id}
                  caption="Planes de mantenimiento accesibles"
                  initialSort={{ key: "createdAt", direction: "desc" }}
                />
              </div>
            </section>
          ) : (
            <div
              className={styles.board}
              aria-label="Tablero de planes por estado"
              data-print-hide
            >
              {boardStatuses
                .filter((status) => !search.status || status === search.status)
                .map((status) => {
                  const columnPlans = filtered.filter(
                    (plan) => plan.status === status,
                  );
                  return (
                    <section key={status} className={styles.boardColumn}>
                      <header className={styles.boardColumnHeader}>
                        <span
                          className={styles.statusDot}
                          style={{ background: statusAccent[status] }}
                          aria-hidden="true"
                        />
                        <h2>{PLAN_STATUS_LABELS[status]}</h2>
                        <span className={styles.columnCount}>
                          {columnPlans.length}
                        </span>
                      </header>
                      <div className={styles.boardCards}>
                        {columnPlans.map((plan) => (
                          <PlanCard key={plan.id} plan={plan} />
                        ))}
                        {columnPlans.length === 0 ? (
                          <p className={styles.boardEmpty}>
                            Sin planes en este estado.
                          </p>
                        ) : null}
                      </div>
                    </section>
                  );
                })}
            </div>
          )}

          <div className="print-only">
            <table className={styles.printTable}>
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Línea</th>
                  <th>Creador</th>
                  <th>Creación</th>
                  <th>Tareas</th>
                  <th>Avance</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((plan) => (
                  <tr key={plan.id}>
                    <td>{plan.code}</td>
                    <td>{plan.lineName}</td>
                    <td>{plan.createdByName}</td>
                    <td>{formatDate(plan.createdAt)}</td>
                    <td>{plan.tasks.length}</td>
                    <td>{plan.progress}%</td>
                    <td>{PLAN_STATUS_LABELS[plan.status]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <PrintFooter />
          </div>

          <p className={styles.footnote}>
            {planningLines} líneas visibles · Datos demostrativos. La
            exportación conserva los filtros aplicados.
          </p>
        </>
      ) : null}

      <GeneratePlanModal
        open={generateOpen}
        onClose={() => setGenerateOpen(false)}
        onCreated={(plan) => {
          void navigate({ to: "/plans/$planId", params: { planId: plan.id } });
        }}
      />
    </div>
  );
}
