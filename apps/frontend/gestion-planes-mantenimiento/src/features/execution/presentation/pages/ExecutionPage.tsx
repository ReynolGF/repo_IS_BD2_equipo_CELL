import { Link, useNavigate } from "@tanstack/react-router";
import {
  Check,
  ChevronRight,
  ClipboardList,
  Download,
  RotateCcw,
  UserRound,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useToastStore } from "#/app/ToastStore";
import { useAuthorization } from "#/features/auth";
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
import { ProgressBar } from "#/shared/components/ProgressBar";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { usePdfExport } from "#/shared/hooks/usePdfExport";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import type {
  ExecutionPlan,
  ExecutionReinspection,
} from "../../domain/entities/executionPlan";
import { InterventionForm } from "../components/InterventionForm";
import { PlanInterventionsPanel } from "../components/PlanInterventionsPanel";
import { ResolveReinspectionModal } from "../components/ResolveReinspectionModal";
import { useCompletePlan } from "../hooks/useCompletePlan";
import { useExecutionPlans } from "../hooks/useExecutionPlans";
import { useOperatorOverview } from "../hooks/useOperatorOverview";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

export interface ExecutionSearch {
  plan: string;
}

interface ExecutionPageProps {
  search: ExecutionSearch;
  onSearchChange: (patch: Partial<ExecutionSearch>) => void;
}

const statusMeta = {
  asignado: { label: "Asignado", tone: "info" as const },
  "en-ejecucion": { label: "En ejecución", tone: "primary" as const },
  completado: { label: "Completado", tone: "success" as const },
};

export function ExecutionPage({ search, onSearchChange }: ExecutionPageProps) {
  const plansQuery = useExecutionPlans();
  const operatorOverview = useOperatorOverview();
  const completeMutation = useCompletePlan();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const { user, hasPermission } = useAuthorization();
  const { exportPdf } = usePdfExport();
  const [selectedTaskId, setSelectedTaskId] = useState("");
  const [resolving, setResolving] = useState<{
    plan: ExecutionPlan;
    reinspection: ExecutionReinspection;
  } | null>(null);

  const plans = plansQuery.data ?? [];
  const isOperator = user?.role === "operator";
  const canClosePlans = user?.role === "admin" || user?.role === "boss";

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
    if (!selectedPlan) return;
    const current = selectedPlan.tasks.find(
      (task) => task.id === selectedTaskId,
    );
    if (current && !current.completed) return;
    const next =
      selectedPlan.tasks.find((task) => !task.completed) ??
      selectedPlan.tasks[0];
    setSelectedTaskId(next?.id ?? "");
  }, [selectedPlan, selectedTaskId]);

  const selectedTask = selectedPlan?.tasks.find(
    (task) => task.id === selectedTaskId,
  );
  const completedTasks =
    selectedPlan?.tasks.filter((task) => task.completed) ?? [];

  const overviewColumns: Column<ExecutionPlan>[] = [
    {
      key: "code",
      header: "Plan",
      accessor: (plan) => plan.code,
      sortable: true,
      render: (plan) => (
        <Link
          to="/plans/$planId"
          params={{ planId: plan.id }}
          className={styles.planLink}
        >
          <strong>{plan.code}</strong>
          <small>{plan.lineName}</small>
        </Link>
      ),
    },
    {
      key: "operators",
      header: "Operarios",
      accessor: (plan) => plan.operators.join(", "),
      sortable: true,
      render: (plan) => (
        <span className={styles.operatorNames}>
          <UserRound size={13} aria-hidden="true" />{" "}
          {plan.operators.join(", ") || "Sin asignar"}
        </span>
      ),
    },
    {
      key: "tasks",
      header: "Tareas",
      accessor: (plan) =>
        `${plan.tasks.filter((task) => task.completed).length}/${plan.tasks.length}`,
      render: (plan) => (
        <span className={styles.taskCount}>
          {plan.tasks.filter((task) => task.completed).length}/
          {plan.tasks.length}
        </span>
      ),
    },
    {
      key: "progress",
      header: "Avance",
      accessor: (plan) => plan.progress,
      sortable: true,
      width: "180px",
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
      render: (plan) => (
        <Badge tone={statusMeta[plan.status].tone} dot>
          {statusMeta[plan.status].label}
        </Badge>
      ),
    },
    {
      key: "reinspections",
      header: "Reinspecciones",
      accessor: (plan) => plan.reinspections.length,
      sortable: true,
      align: "center",
      render: (plan) =>
        plan.reinspections.length > 0 ? (
          <Badge tone="warning">{plan.reinspections.length}</Badge>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    },
  ];

  if (canClosePlans) {
    overviewColumns.push({
      key: "actions",
      header: "Acciones",
      accessor: () => "",
      render: (plan) =>
        plan.status === "en-ejecucion" ? (
          <Button
            variant="subtle"
            size="small"
            icon={<Check size={13} aria-hidden="true" />}
            disabled={completeMutation.isPending}
            onClick={() => void handleComplete(plan)}
            data-print-hide
          >
            Cerrar plan
          </Button>
        ) : (
          <span className={styles.muted}>—</span>
        ),
    });
  }

  return (
    <div className={sharedStyles.page}>
      <PrintHeader
        title="Ejecución y reinspecciones"
        subtitle={
          selectedPlan
            ? `${selectedPlan.code} · ${selectedPlan.lineName} · ${selectedPlan.progress}% de avance`
            : `${plans.length} planes en ejecución`
        }
      />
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
            : "Consulta el avance de los planes asignados, los operarios responsables y las reinspecciones abiertas."
        }
        actions={
          <>
            {isOperator &&
            selectedPlan &&
            selectedPlan.status === "en-ejecucion" ? (
              <Button
                icon={<Check size={16} aria-hidden="true" />}
                onClick={() => void handleComplete(selectedPlan)}
                disabled={completeMutation.isPending}
                data-print-hide
              >
                {completeMutation.isPending ? "Cerrando…" : "Cerrar plan"}
              </Button>
            ) : null}
            <Button
              variant="secondary"
              icon={<RotateCcw size={16} aria-hidden="true" />}
              onClick={() =>
                void navigate({ to: "/execution/reinspections" })
              }
              data-print-hide
            >
              Todas las reinspecciones
            </Button>
            <Button
              variant="secondary"
              icon={<Download size={16} aria-hidden="true" />}
              onClick={exportPdf}
              data-print-hide
            >
              Exportar PDF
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
              <section className={sharedStyles.panel}>
                <div className={sharedStyles.panelHeader}>
                  <div>
                    <h2 className={sharedStyles.panelTitle}>
                      Mis líneas y planes asignados
                    </h2>
                    <p className={sharedStyles.panelSubtitle}>
                      Resumen del operario según los endpoints del backend.
                      {operatorOverview.data.lines.length > 0
                        ? ` Líneas: ${operatorOverview.data.lines
                            .map((line) => line.name)
                            .join(", ")}.`
                        : ""}
                    </p>
                  </div>
                  <Badge tone="info">
                    {operatorOverview.data.plans.length} líneas con planes
                  </Badge>
                </div>
                <div className={sharedStyles.panelBody}>
                  {operatorOverview.data.plans.length === 0 ? (
                    <p className="hint">
                      No tienes planes asignados en este momento.
                    </p>
                  ) : (
                    <div className={styles.operatorOverviewList}>
                      {operatorOverview.data.plans.map((group) => (
                        <div
                          key={group.line.id}
                          className={styles.operatorOverviewGroup}
                        >
                          <div>
                            <strong>{group.line.name}</strong>
                            <small>{group.line.process}</small>
                          </div>
                          <div className={styles.operatorPlanChips}>
                            {group.plans.map((entry) => (
                              <button
                                key={entry.plan.id}
                                type="button"
                                className={styles.operatorPlanChip}
                                onClick={() =>
                                  onSearchChange({ plan: entry.plan.id })
                                }
                              >
                                <strong>{entry.plan.code}</strong>
                                <span>
                                  {statusMeta[entry.plan.status].label}
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            ) : null}

            <div
              className={styles.planPicker}
              aria-label="Seleccionar plan asignado"
              data-print-hide
            >
              {plans.map((plan) => (
                <button
                  key={plan.id}
                  type="button"
                  className={[
                    styles.planChip,
                    selectedPlan?.id === plan.id
                      ? styles.planChipActive
                      : undefined,
                  ]
                    .filter(Boolean)
                    .join(" ")}
                  onClick={() => onSearchChange({ plan: plan.id })}
                  aria-pressed={selectedPlan?.id === plan.id}
                >
                  <span>
                    <strong>{plan.code}</strong>
                    <small>{plan.lineName}</small>
                  </span>
                  <Badge tone={statusMeta[plan.status].tone}>
                    {statusMeta[plan.status].label}
                  </Badge>
                </button>
              ))}
            </div>

            {selectedPlan ? (
              <>
                <section className={styles.executionHero}>
                  <div>
                    <span className={styles.execHeroEyebrow}>
                      Plan asignado
                    </span>
                    <h2>
                      {selectedPlan.code} · {selectedPlan.lineName}
                    </h2>
                    <p>
                      {selectedPlan.tasks.length} tareas ·{" "}
                      {completedTasks.length} registradas · estado{" "}
                      {statusMeta[selectedPlan.status].label.toLowerCase()}
                    </p>
                  </div>
                  <div className={styles.heroProgress}>
                    <strong>{selectedPlan.progress}%</strong>
                    <ProgressBar
                      value={selectedPlan.progress}
                      label={`Avance de ${selectedPlan.code}`}
                    />
                  </div>
                </section>

                {selectedPlan.status === "completado" ? (
                  <div className={styles.completedBanner}>
                    <Check size={18} aria-hidden="true" />
                    <div>
                      <strong>Plan completado</strong>
                      <p>
                        El plan fue cerrado. Puedes consultar el resumen y el
                        historial de intervenciones.
                      </p>
                    </div>
                  </div>
                ) : null}

                <div className={styles.executionGrid}>
                  <section
                    className={styles.taskListPanel}
                    aria-label="Tareas asignadas"
                  >
                    <header className={styles.taskListHeader}>
                      <div>
                        <h2>Tareas del plan</h2>
                        <p>Una intervención por vez.</p>
                      </div>
                      <Badge tone="neutral">
                        {completedTasks.length}/{selectedPlan.tasks.length}
                      </Badge>
                    </header>
                    <ul className={styles.taskList}>
                      {selectedPlan.tasks.map((task, index) => (
                        <li key={task.id}>
                          <button
                            type="button"
                            className={[
                              styles.taskItem,
                              selectedTaskId === task.id
                                ? styles.taskItemActive
                                : undefined,
                              task.completed ? styles.taskItemDone : undefined,
                            ]
                              .filter(Boolean)
                              .join(" ")}
                            onClick={() => setSelectedTaskId(task.id)}
                            aria-pressed={selectedTaskId === task.id}
                          >
                            <span
                              className={[
                                styles.taskStep,
                                task.completed
                                  ? styles.taskStepDone
                                  : undefined,
                              ]
                                .filter(Boolean)
                                .join(" ")}
                            >
                              {task.completed ? (
                                <Check size={13} aria-hidden="true" />
                              ) : (
                                index + 1
                              )}
                            </span>
                            <span className={styles.taskItemBody}>
                              <strong>{task.title}</strong>
                              <small>{task.equipmentName}</small>
                              <span className={styles.taskBadges}>
                                <TaskTypeBadge type={task.type} />
                                <CriticalityBadge
                                  criticality={task.criticality}
                                />
                              </span>
                            </span>
                            <ChevronRight size={15} aria-hidden="true" />
                          </button>
                        </li>
                      ))}
                    </ul>

                    {selectedPlan.reinspections.length > 0 ? (
                      <div className={styles.reinspectionList}>
                        <h3>Reinspecciones del plan</h3>
                        {selectedPlan.reinspections.map((reinspection) => (
                          <div
                            key={reinspection.id}
                            className={styles.reinspectionItem}
                          >
                            <div>
                              <Badge
                                tone={
                                  reinspection.status === "pendiente"
                                    ? "warning"
                                    : reinspection.status === "atendida"
                                      ? "info"
                                      : "success"
                                }
                                dot
                              >
                                {reinspection.status}
                              </Badge>
                              <p>{reinspection.reason}</p>
                              <small>
                                {formatDateTime(reinspection.createdAt)}
                                {reinspection.supportTechnicianName
                                  ? ` · Apoyo: ${reinspection.supportTechnicianName}`
                                  : ""}
                              </small>
                              {reinspection.result ? (
                                <small className={styles.reinspectionResult}>
                                  Resultado: {reinspection.result}
                                </small>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : null}
                  </section>

                  {selectedTask ? (
                    <InterventionForm
                      key={selectedTask.id}
                      plan={selectedPlan}
                      task={selectedTask}
                      onRecorded={() => {
                        const next = selectedPlan.tasks.find(
                          (task) =>
                            !task.completed && task.id !== selectedTask.id,
                        );
                        if (next) setSelectedTaskId(next.id);
                      }}
                    />
                  ) : (
                    <div className={sharedStyles.panel}>
                      <div className={sharedStyles.emptyState}>
                        <p className={sharedStyles.emptyText}>
                          Selecciona una tarea para registrar la intervención.
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <PlanInterventionsPanel
                  planId={selectedPlan.id}
                  planCode={selectedPlan.code}
                  allowReinspectionRequest
                />
              </>
            ) : null}
          </>
        ) : (
          <>
            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    Planes en ejecución
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Asignación, avance y reinspecciones registradas. El detalle
                    completo abre en el plan.
                  </p>
                </div>
                <Badge tone="neutral">
                  <ClipboardList size={12} aria-hidden="true" /> {plans.length}{" "}
                  planes
                </Badge>
              </div>
              <div
                className={sharedStyles.panelBody}
                style={{ paddingTop: 12 }}
              >
                <DataTable
                  rows={plans}
                  columns={overviewColumns}
                  getRowId={(plan) => plan.id}
                  caption="Planes en ejecución asignados a operarios"
                  initialSort={{ key: "progress", direction: "desc" }}
                />
              </div>
            </section>

            <section className={sharedStyles.panel}>
              <div className={sharedStyles.panelHeader}>
                <div>
                  <h2 className={sharedStyles.panelTitle}>
                    Reinspecciones activas
                  </h2>
                  <p className={sharedStyles.panelSubtitle}>
                    Solicitudes que requieren atención técnica.
                  </p>
                </div>
                <RotateCcw size={17} aria-hidden="true" />
              </div>
              <div className={sharedStyles.panelBody}>
                {plans.flatMap((plan) =>
                  plan.reinspections
                    .filter((reinspection) => reinspection.status !== "cerrada")
                    .map((reinspection) => (
                      <div
                        key={reinspection.id}
                        className={styles.reinspectionOverview}
                      >
                        <div>
                          <Badge tone="warning">{reinspection.status}</Badge>
                          <strong>
                            {plan.code} · {plan.lineName}
                          </strong>
                          <p>{reinspection.reason}</p>
                          <small>
                            {formatDateTime(reinspection.createdAt)}
                            {reinspection.supportTechnicianName
                              ? ` · Apoyo: ${reinspection.supportTechnicianName}`
                              : ""}
                          </small>
                          {reinspection.result ? (
                            <small className={styles.reinspectionResult}>
                              Resultado: {reinspection.result}
                            </small>
                          ) : null}
                        </div>
                        <div className={styles.reinspectionActions}>
                          {hasPermission("execution.resolveReinspection") &&
                          reinspection.status === "pendiente" &&
                          (!reinspection.supportTechnicianName ||
                            reinspection.supportTechnicianName ===
                              user?.name) ? (
                            <Button
                              variant="subtle"
                              size="small"
                              onClick={() =>
                                setResolving({ plan, reinspection })
                              }
                              data-print-hide
                            >
                              Registrar resultado
                            </Button>
                          ) : null}
                          <Link
                            to="/plans/$planId"
                            params={{ planId: plan.id }}
                            className={styles.detailLink}
                            data-print-hide
                          >
                            Ver plan{" "}
                            <ChevronRight size={13} aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    )),
                )}
                {plans.every((plan) =>
                  plan.reinspections.every(
                    (reinspection) => reinspection.status !== "pendiente",
                  ),
                ) ? (
                  <p className="hint">No hay reinspecciones pendientes.</p>
                ) : null}
              </div>
            </section>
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
        onClose={() => setResolving(null)}
      />

      <div className="print-only">
        <PrintFooter />
      </div>
    </div>
  );
}
