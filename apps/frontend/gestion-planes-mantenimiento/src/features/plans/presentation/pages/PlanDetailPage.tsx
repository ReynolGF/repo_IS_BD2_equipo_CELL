import { Link } from "@tanstack/react-router";
import { ArrowLeft, MessageSquareText, ShieldCheck, UserCheck } from "lucide-react";
import { useState } from "react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import {
  TaskDetailModal,
} from "#/features/tasks/presentation/components/TaskDetailModal";
import { Button } from "#/shared/components/Button";
import { ErrorState } from "#/shared/components/ErrorState";
import { LoadingState } from "#/shared/components/LoadingState";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { formatDate } from "#/shared/utils/formatDate";
import { AssignPlanModal } from "../components/AssignPlanModal";
import { PlanAssignmentPanel } from "../components/PlanAssignmentPanel";
import { PlanHero } from "../components/PlanHero";
import { PlanParametersPanel } from "../components/PlanParametersPanel";
import { PlanReviewsPanel } from "../components/PlanReviewsPanel";
import { PlanTasksPanel } from "../components/PlanTasksPanel";
import { ReviewPlanModal } from "../components/ReviewPlanModal";
import { ValidatePlanModal } from "../components/ValidatePlanModal";
import { canPlanAction, canReviewPlan } from "../../domain/state/planWorkflow";
import { usePlan } from "../hooks/planHooks";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

export function PlanDetailPage({ planId }: { planId: string }) {
  const planQuery = usePlan(planId);
  const { user, hasPermission } = useAuthorization();
  const [validateOpen, setValidateOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);
  const [detailTaskId, setDetailTaskId] = useState<string | null>(null);

  if (planQuery.isPending) {
    return <LoadingState label="Cargando detalle del plan…" />;
  }

  if (planQuery.isError) {
    return (
      <div className={sharedStyles.page}>
        <ErrorState
          message="El plan no existe o no tienes acceso a su línea. Verifica el enlace o vuelve al listado."
          onRetry={() => void planQuery.refetch()}
        />
        <Link
          to="/plans"
          search={{ view: "board", q: "", status: "", line: "" }}
          className={styles.backLink}
        >
          <ArrowLeft size={15} aria-hidden="true" /> Volver a planes
        </Link>
      </div>
    );
  }

  const plan = planQuery.data;
  const completedTasks = plan.tasks.filter((task) => task.completed).length;
  // Solo admin y jefe de planta pueden consultar las asignaciones del plan.
  const canViewAssignments =
    hasPermission("plans.assign") || hasPermission("plans.review");
  const workflowContext = { user, hasPermission };
  const canValidatePlan = canPlanAction("validate", plan, workflowContext);
  const canReviewPlanAction = canReviewPlan(plan, workflowContext);
  const canAssignPlan = canPlanAction("assign", plan, workflowContext);

  return (
    <div className={sharedStyles.page}>
      <Link
        to="/plans"
        search={{ view: "board", q: "", status: "", line: "" }}
        className={styles.backLink}
      >
        <ArrowLeft size={15} aria-hidden="true" /> Volver a planes
      </Link>

      <PageHeader
        eyebrow={`Plan ${plan.code}`}
        title={`${plan.lineName} · ${plan.tasks.length} tareas`}
        description={`Creado por ${plan.createdByName} el ${formatDate(plan.createdAt)}. ${canViewAssignments ? "Revisa parámetros, historial y asignación." : "Revisa parámetros e historial."}`}
        actions={
          <>
            {canValidatePlan ? (
              <Button
                onClick={() => setValidateOpen(true)}
                icon={<ShieldCheck size={16} aria-hidden="true" />}
              >
                Validar plan
              </Button>
            ) : null}
            {canReviewPlanAction ? (
              <Button
                onClick={() => setReviewOpen(true)}
                icon={<MessageSquareText size={16} aria-hidden="true" />}
              >
                Revisar plan
              </Button>
            ) : null}
            {canAssignPlan ? (
              <Button
                onClick={() => setAssignOpen(true)}
                icon={<UserCheck size={16} aria-hidden="true" />}
              >
                Asignar plan
              </Button>
            ) : null}
          </>
        }
      />

      <PlanHero
        plan={plan}
        completedTasks={completedTasks}
        canViewAssignments={canViewAssignments}
      />

      <div className={styles.detailGrid}>
        <PlanTasksPanel
          plan={plan}
          canViewAssignments={canViewAssignments}
          onSelectTask={setDetailTaskId}
        />

        <aside className={styles.sideStack}>
          <PlanParametersPanel plan={plan} />
          <PlanReviewsPanel
            reviews={plan.reviews}
            latestReview={plan.reviews[0]}
            planStatus={plan.status}
          />
          {canViewAssignments ? (
            <PlanAssignmentPanel
              plan={plan}
              canAssignPlan={canAssignPlan}
              onAssign={() => setAssignOpen(true)}
            />
          ) : null}
        </aside>
      </div>

      <Note>
        La edición posterior, las transiciones definitivas y la posibilidad de
        aprobar por técnico o jefe de planta siguen pendientes de confirmación.
        Esta vista sólo refleja el estado devuelto por el servicio demostrativo.
      </Note>

      <TaskDetailModal
        taskId={detailTaskId}
        onClose={() => setDetailTaskId(null)}
      />
      <ValidatePlanModal
        open={validateOpen}
        plan={plan}
        onClose={() => setValidateOpen(false)}
      />
      <ReviewPlanModal
        open={reviewOpen}
        plan={plan}
        onClose={() => setReviewOpen(false)}
      />
      <AssignPlanModal
        open={assignOpen}
        plan={plan}
        onClose={() => setAssignOpen(false)}
      />
    </div>
  );
}
