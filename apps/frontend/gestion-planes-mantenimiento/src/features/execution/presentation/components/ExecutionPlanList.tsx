/**
 * Vista del operario: selector de planes asignados, cabecera del plan, lista de tareas con selección, formulario de intervención e historial de intervenciones.
 */

import { Check, ChevronRight } from "lucide-react";
import { Badge } from "#/shared/components/Badge";
import { CriticalityBadge, TaskTypeBadge } from "#/shared/components/DomainBadge";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import type { ExecutionPlan } from "../../domain/entities/executionPlan";
import { useExecutionDispatch, useExecutionState } from "../state/executionContext";
import { EXECUTION_STATUS_META, reinspectionTone } from "../utils/executionLabels";
import { InterventionForm } from "./InterventionForm";
import { PlanInterventionsPanel } from "./PlanInterventionsPanel";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/execution.module.css";

interface ExecutionPlanListProps {
  plans: ExecutionPlan[];
  selectedPlan: ExecutionPlan | undefined;
  onSelectPlan: (planId: string) => void;
}

/**
 * Vista del operario: selector de planes, detalle del plan elegido, lista de
 * tareas, formulario de intervención y panel de intervenciones.
 */
export function ExecutionPlanList({
  plans,
  selectedPlan,
  onSelectPlan,
}: ExecutionPlanListProps) {
  const { selectedTaskId } = useExecutionState();
  const dispatch = useExecutionDispatch();

  const selectedTask = selectedPlan?.tasks.find(
    (task) => task.id === selectedTaskId,
  );
  const completedTasks =
    selectedPlan?.tasks.filter((task) => task.completed) ?? [];

  return (
    <>
      <div className={styles.planPicker} aria-label="Seleccionar plan asignado">
        {plans.map((plan) => (
          <button
            key={plan.id}
            type="button"
            className={[
              styles.planChip,
              selectedPlan?.id === plan.id ? styles.planChipActive : undefined,
            ]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onSelectPlan(plan.id)}
            aria-pressed={selectedPlan?.id === plan.id}
          >
            <span>
              <strong>{plan.code}</strong>
              <small>{plan.lineName}</small>
            </span>
            <Badge tone={EXECUTION_STATUS_META[plan.status].tone}>
              {EXECUTION_STATUS_META[plan.status].label}
            </Badge>
          </button>
        ))}
      </div>

      {selectedPlan ? (
        <>
          <section className={styles.executionHero}>
            <div>
              <span className={styles.execHeroEyebrow}>Plan asignado</span>
              <h2>
                {selectedPlan.code} · {selectedPlan.lineName}
              </h2>
              <p>
                {selectedPlan.tasks.length} tareas · {completedTasks.length}{" "}
                registradas · estado{" "}
                {EXECUTION_STATUS_META[
                  selectedPlan.status
                ].label.toLowerCase()}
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
                      onClick={() =>
                        dispatch({ type: "task/selected", taskId: task.id })
                      }
                      aria-pressed={selectedTaskId === task.id}
                    >
                      <span
                        className={[
                          styles.taskStep,
                          task.completed ? styles.taskStepDone : undefined,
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
                          <CriticalityBadge criticality={task.criticality} />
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
                        <Badge tone={reinspectionTone(reinspection.status)} dot>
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
                onRecorded={() =>
                  dispatch({
                    type: "task/advancedAfterRecorded",
                    plan: selectedPlan,
                    recordedTaskId: selectedTask.id,
                  })
                }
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
  );
}
