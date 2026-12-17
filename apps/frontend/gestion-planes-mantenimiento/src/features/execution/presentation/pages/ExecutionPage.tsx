/**
 * Página `/execution`: envuelve el contenido en `ExecutionProvider` y muestra la vista del operario o la vista general con tabla y reinspecciones activas según el rol.
 */

import { useEffect } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Check, RotateCcw } from "lucide-react";
import { useToastStore } from "#/app/state/toastStore";
import {
  canCompleteExecutionPlan,
  canViewPlanOperators,
  isOperator as isOperatorRule,
} from "#/shared/domain/auth/accessSpecs";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Button } from "#/shared/components/Button";
import { PageHeader } from "#/shared/components/PageHeader";
import { Note } from "#/shared/components/Note";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import type { ExecutionPlan } from "../../domain/entities/executionPlan";
import { canExecuteAction } from "../../domain/state/executionWorkflow";
import { ActiveReinspectionsPanel } from "../components/ActiveReinspectionsPanel";
import { ExecutionOverviewTable } from "../components/ExecutionOverviewTable";
import { ExecutionPlanList } from "../components/ExecutionPlanList";
import { OperatorOverviewPanel } from "../components/OperatorOverviewPanel";
import { ResolveReinspectionModal } from "../components/ResolveReinspectionModal";
import { useCompletePlan } from "../hooks/useCompletePlan";
import { useExecutionPlans } from "../hooks/useExecutionPlans";
import { useOperatorOverview } from "../hooks/useOperatorOverview";
import { ExecutionProvider } from "../state/ExecutionProvider";
import { useExecutionDispatch, useExecutionState } from "../state/executionContext";
import sharedStyles from "#/shared/styles/components.module.css";

/**
 * Search params de la página de ejecución (`plan`: id del plan seleccionado o vacío).
 */
export interface ExecutionSearch {
  plan: string;
}

interface ExecutionPageProps {
  search: ExecutionSearch;
  onSearchChange: (patch: Partial<ExecutionSearch>) => void;
}

/**
 * Página de ejecución: el estado local (tarea activa y reinspección en curso)
 * se gestiona con reducer + Context; la UI se reparte en subcomponentes.
 */
export function ExecutionPage(props: ExecutionPageProps) {
  return (
    <ExecutionProvider>
      <ExecutionContent {...props} />
    </ExecutionProvider>
  );
}

function ExecutionContent({ search, onSearchChange }: ExecutionPageProps) {
  const plansQuery = useExecutionPlans();
  const operatorOverview = useOperatorOverview();
  const completeMutation = useCompletePlan();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const { can, hasPermission } = useAuthorization();
  const { selectedTaskId, resolving } = useExecutionState();
  const dispatch = useExecutionDispatch();

  const plans = plansQuery.data ?? [];
  const isOperator = can(isOperatorRule);
  const canClosePlans = can(canCompleteExecutionPlan);
  // El técnico no puede consultar las asignaciones de un plan.
  const canViewOperators = can(canViewPlanOperators);

  const handleComplete = async (plan: ExecutionPlan) => {
    try {
      await completeMutation.mutateAsync(plan.id);
      pushToast({
        tone: "success",
        title: "Plan cerrado",
        description: `${plan.code} quedó marcado como completado.`,
      });
    } catch (caught) {
      pushToast({
        tone: "error",
        title: "No se pudo cerrar el plan",
        description: getErrorMessage(caught),
      });
    }
  };

  const selectedPlan =
    plans.find((plan) => plan.id === search.plan) ??
    (isOperator
      ? (plans.find((plan) => plan.status !== "completado") ?? plans[0])
      : undefined);

  useEffect(() => {
    dispatch({ type: "task/synced", plan: selectedPlan ?? null });
  }, [selectedPlan, selectedTaskId, dispatch]);

  return (
    <div className={sharedStyles.page}>
      <PageHeader
        eyebrow="Trabajo en planta"
        title={
          isOperator
            ? "Mis planes y tareas asignadas"
            : "Seguimiento de ejecución"
        }
        description={
          isOperator
            ? "Selecciona un plan, revisa tus tareas y registra una intervención por vez. La solicitud de reinspección queda vinculada a la intervención registrada."
            : canViewOperators
              ? "Consulta el avance de los planes asignados, los operarios responsables y las reinspecciones abiertas."
              : "Consulta el avance de los planes, las tareas y las reinspecciones abiertas."
        }
        actions={
          <>
            {isOperator &&
            selectedPlan &&
            canExecuteAction("complete", selectedPlan.status) ? (
              <Button
                icon={<Check size={16} aria-hidden="true" />}
                onClick={() => void handleComplete(selectedPlan)}
                disabled={completeMutation.isPending}
              >
                {completeMutation.isPending ? "Cerrando…" : "Cerrar plan"}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              icon={<RotateCcw size={16} aria-hidden="true" />}
              onClick={() => void navigate({ to: "/execution/reinspections" })}
            >
              Todas las reinspecciones
            </Button>
          </>
        }
      />

      {plansQuery.isPending ? (
        <LoadingState label="Cargando planes en ejecución…" />
      ) : null}
      {plansQuery.isError ? (
        <ErrorState
          message="No fue posible cargar los planes asignados. Revisa la sesión y vuelve a intentar."
          onRetry={() => void plansQuery.refetch()}
        />
      ) : null}

      {plansQuery.isSuccess ? (
        plans.length === 0 ? (
          <div className={sharedStyles.panel}>
            <div className={sharedStyles.emptyState}>
              <p className={sharedStyles.emptyTitle}>Sin planes asignados</p>
              <p className={sharedStyles.emptyText}>
                {isOperator
                  ? "Cuando el administrador asigne un plan a tu usuario aparecerá aquí."
                  : "No hay planes asignados a operarios en este momento."}
              </p>
            </div>
          </div>
        ) : isOperator ? (
          <>
            {operatorOverview.data ? (
              <OperatorOverviewPanel
                plans={operatorOverview.data.plans}
                lines={operatorOverview.data.lines}
                onSelectPlan={(planId) => onSearchChange({ plan: planId })}
              />
            ) : null}

            <ExecutionPlanList
              plans={plans}
              selectedPlan={selectedPlan}
              onSelectPlan={(planId) => onSearchChange({ plan: planId })}
            />
          </>
        ) : (
          <>
            <ExecutionOverviewTable
              plans={plans}
              canViewOperators={canViewOperators}
              canClosePlans={canClosePlans}
              isCompleting={completeMutation.isPending}
              onComplete={(plan) => void handleComplete(plan)}
              onOpenPlan={(plan) =>
                void navigate({
                  to: "/plans/$planId",
                  params: { planId: plan.id },
                })
              }
            />

            <ActiveReinspectionsPanel
              plans={plans}
              canResolveReinspection={hasPermission(
                "execution.resolveReinspection",
              )}
              onResolve={(plan, reinspection) =>
                dispatch({ type: "resolving/started", plan, reinspection })
              }
            />
          </>
        )
      ) : null}

      <Note>
        El backend registra las intervenciones sobre planes aprobados o en
        ejecución y permite varias intervenciones por tarea. El cierre del plan
        es explícito (operario asignado, jefe de planta o administrador). La
        edición o eliminación de intervenciones y reinspecciones no está
        expuesta por el backend.
      </Note>

      <ResolveReinspectionModal
        open={Boolean(resolving)}
        plan={resolving?.plan ?? null}
        reinspection={resolving?.reinspection ?? null}
        onClose={() => dispatch({ type: "resolving/cleared" })}
      />
    </div>
  );
}
