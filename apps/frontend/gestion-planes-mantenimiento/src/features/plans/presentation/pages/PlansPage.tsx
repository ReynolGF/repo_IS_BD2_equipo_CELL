import { useNavigate } from "@tanstack/react-router";
import { FilterX, LayoutGrid, Plus, Table2 } from "lucide-react";
import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { SearchInput } from "#/shared/components/SearchInput";
import { Segmented } from "#/shared/components/Segmented";
import { PLAN_STATUS_LABELS } from "#/shared/types/domain";
import { GeneratePlanModal } from "../components/GeneratePlanModal";
import { PlanBoard } from "../components/PlanBoard";
import { PlanTable } from "../components/PlanTable";
import { PLAN_STATUS_ORDER } from "../../domain/state/planWorkflow";
import { usePlans } from "../hooks/planHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

export interface PlansSearch {
  view: "board" | "table";
  q: string;
  status: string;
  line: string;
}

interface PlansPageProps {
  search: PlansSearch;
  onSearchChange: (patch: Partial<PlansSearch>) => void;
}

export function PlansPage({ search, onSearchChange }: PlansPageProps) {
  const plansQuery = usePlans();
  const { hasPermission } = useAuthorization();
  const navigate = useNavigate();
  const [generateOpen, setGenerateOpen] = useState(false);

  const plans = plansQuery.data ?? [];
  const lineOptions = [
    ...new Map(plans.map((plan) => [plan.lineId, plan.lineName])).entries(),
  ];

  const query = search.q.trim().toLowerCase();
  const filtered = plans.filter((plan) => {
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

  const hasFilters = Boolean(search.q || search.status || search.line);
  const clearFilters = () => onSearchChange({ q: "", status: "", line: "" });

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Planes de mantenimiento"
        title="Genera, revisa y asigna con trazabilidad"
        description="El estado del plan, sus parámetros y las observaciones de revisión permanecen visibles para cada actor autorizado."
        actions={
          hasPermission("plans.generate") ? (
            <Button
              icon={<Plus size={16} aria-hidden="true" />}
              onClick={() => setGenerateOpen(true)}
            >
              Generar plan
            </Button>
          ) : null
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
          <div className={sharedStyles.toolbar}>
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
                {PLAN_STATUS_ORDER.map((status) => (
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
                  onClick={clearFilters}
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
                <Button variant="secondary" onClick={clearFilters}>
                  Limpiar filtros
                </Button>
              </div>
            </div>
          ) : search.view === "table" ? (
            <PlanTable
              plans={filtered}
              isFetching={plansQuery.isFetching}
              onOpenPlan={(plan) =>
                void navigate({
                  to: "/plans/$planId",
                  params: { planId: plan.id },
                })
              }
            />
          ) : (
            <PlanBoard
              plans={filtered}
              statuses={PLAN_STATUS_ORDER}
              statusFilter={search.status}
            />
          )}

          <p className={styles.footnote}>
            {lineOptions.length} líneas visibles · Datos demostrativos.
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
