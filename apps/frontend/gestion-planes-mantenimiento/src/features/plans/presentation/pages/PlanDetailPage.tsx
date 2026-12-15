import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  CalendarDays,
  Download,
  Layers3,
  ListChecks,
  MessageSquareText,
  Percent,
  UserCheck,
  UserRound,
} from "lucide-react";
import { useState } from "react";
import { useAuthorization } from "#/features/auth";
import { Avatar } from "#/shared/components/Avatar";
import { Badge } from "#/shared/components/Badge";
import { Button } from "#/shared/components/Button";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import {
  CriticalityBadge,
  InterventionResultBadge,
  TaskTypeBadge,
} from "#/shared/components/DomainBadge";
import { Note } from "#/shared/components/Note";
import { PageHeader } from "#/shared/components/PageHeader";
import { PrintFooter, PrintHeader } from "#/shared/components/PrintHeader";
import { ProgressBar } from "#/shared/components/ProgressBar";
import { ErrorState, LoadingState } from "#/shared/components/States";
import { formatDate } from "#/shared/utils/formatDate";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { formatPercent } from "#/shared/utils/formatPercent";
import type { PlanTask } from "../../domain/entities/plan";
import { PLAN_STATUS_LABELS } from "../../domain/entities/plan";
import { usePlan } from "../hooks/usePlan";
import { AssignPlanModal } from "../components/AssignPlanModal";
import { PlanStatusBadge } from "../components/PlanStatusBadge";
import { ReviewPlanModal } from "../components/ReviewPlanModal";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../../styles/planes.module.css";

export function PlanDetailPage({ planId }: { planId: string }) {
  const planQuery = usePlan(planId);
  const { hasPermission } = useAuthorization();
  const [reviewOpen, setReviewOpen] = useState(false);
  const [assignOpen, setAssignOpen] = useState(false);

  if (planQuery.isPending)
    return <LoadingState label="Cargando detalle del plan…" />;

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
  const completed = plan.tasks.filter((task) => task.completed).length;
  const latestReview = plan.reviews[0];

  const taskColumns: Column<PlanTask>[] = [
    {
      key: "task",
      header: "Tarea",
      accessor: (task) => task.title,
      sortable: true,
      render: (task) => (
        <div className={styles.taskCell}>
          <strong>{task.title}</strong>
          <small>{task.equipmentName}</small>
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
      key: "assignee",
      header: "Responsable",
      accessor: (task) => task.assigneeName ?? "",
      sortable: true,
      render: (task) =>
        task.assigneeName ?? <span className={styles.muted}>Sin asignar</span>,
    },
    {
      key: "result",
      header: "Registro",
      accessor: (task) => (task.completed ? "completada" : "pendiente"),
      sortable: true,
      render: (task) =>
        task.completed ? (
          task.result ? (
            <InterventionResultBadge result={task.result} />
          ) : (
            <Badge tone="success">Completada</Badge>
          )
        ) : (
          <Badge tone="neutral">Pendiente</Badge>
        ),
    },
    {
      key: "date",
      header: "Fecha de registro",
      accessor: (task) => task.completedAt ?? new Date(0),
      sortable: true,
      render: (task) => (task.completedAt ? formatDate(task.completedAt) : "—"),
    },
  ];

  return (
    <div className={sharedStyles.page}>
      <Link
        to="/plans"
        search={{ view: "board", q: "", status: "", line: "" }}
        className={styles.backLink}
        data-print-hide
      >
        <ArrowLeft size={15} aria-hidden="true" /> Volver a planes
      </Link>

      <PrintHeader
        title={`Plan ${plan.code}`}
        subtitle={`${plan.lineName} · ${plan.tasks.length} tareas · ${plan.progress}% de avance`}
        filters={[
          `Creador: ${plan.createdByName}`,
          `Estado: ${PLAN_STATUS_LABELS[plan.status]}`,
        ]}
      />

      <PageHeader
        eyebrow={`Plan ${plan.code}`}
        title={`${plan.lineName} · ${plan.tasks.length} tareas`}
        description={`Creado por ${plan.createdByName} el ${formatDate(plan.createdAt)}. Revisa parámetros, historial y asignación.`}
        actions={
          <>
            <Button
              variant="secondary"
              icon={<Download size={16} aria-hidden="true" />}
              data-print-hide
            >
              Exportar PDF
            </Button>
            {hasPermission("plans.review") &&
            plan.status === "pendiente-revision" ? (
              <Button
                onClick={() => setReviewOpen(true)}
                icon={<MessageSquareText size={16} aria-hidden="true" />}
                data-print-hide
              >
                Revisar plan
              </Button>
            ) : null}
            {hasPermission("plans.assign") && plan.status === "aprobado" ? (
              <Button
                onClick={() => setAssignOpen(true)}
                icon={<UserCheck size={16} aria-hidden="true" />}
                data-print-hide
              >
                Asignar plan
              </Button>
            ) : null}
          </>
        }
      />

      <section className={styles.detailHero}>
        <div className={styles.heroHeader}>
          <div>
            <span className={styles.heroEyebrow}>Plan de mantenimiento</span>
            <h2>{plan.lineName}</h2>
            <p>
              {plan.parameters.systemCoverage}% de cobertura de sistemas y
              equipos
            </p>
          </div>
          <PlanStatusBadge status={plan.status} />
        </div>

        <div className={styles.heroMetrics}>
          <div>
            <span>
              <ListChecks size={14} aria-hidden="true" /> Avance
            </span>
            <strong>{plan.progress}%</strong>
            <ProgressBar value={plan.progress} label="Avance del plan" />
          </div>
          <div>
            <span>
              <Layers3 size={14} aria-hidden="true" /> Tareas
            </span>
            <strong>
              {completed}/{plan.tasks.length}
            </strong>
            <small>registradas</small>
          </div>
          <div>
            <span>
              <CalendarDays size={14} aria-hidden="true" /> Creación
            </span>
            <strong>{formatDate(plan.createdAt)}</strong>
            <small>por {plan.createdByName}</small>
          </div>
          <div>
            <span>
              <UserRound size={14} aria-hidden="true" /> Operarios
            </span>
            <strong>{plan.assignedOperators.length}</strong>
            <small>
              {plan.assignedOperators
                .map((operator) => operator.name)
                .join(", ") || "Sin asignar"}
            </small>
          </div>
        </div>
      </section>

      <div className={styles.detailGrid}>
        <section className={sharedStyles.panel}>
          <div className={sharedStyles.panelHeader}>
            <div>
              <h2 className={sharedStyles.panelTitle}>Tareas incluidas</h2>
              <p className={sharedStyles.panelSubtitle}>
                Contenido, clasificación y registro de ejecución del plan.
              </p>
            </div>
            <Badge tone="neutral">{plan.tasks.length} tareas</Badge>
          </div>
          <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
            <DataTable
              rows={plan.tasks}
              columns={taskColumns}
              getRowId={(task) => task.taskId}
              caption={`Tareas del plan ${plan.code}`}
              emptyMessage="El plan no contiene tareas."
            />
          </div>
        </section>

        <aside className={styles.sideStack}>
          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Parámetros de generación
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Persistidos junto al plan.
                </p>
              </div>
              <Percent size={17} aria-hidden="true" />
            </div>
            <div className={sharedStyles.panelBody}>
              <div className={styles.mixBar}>
                <span
                  className={styles.mixPreventive}
                  style={{ width: `${plan.parameters.preventiveShare}%` }}
                />
                <span
                  className={styles.mixCorrective}
                  style={{ width: `${plan.parameters.correctiveShare}%` }}
                />
                <span
                  className={styles.mixPredictive}
                  style={{ width: `${plan.parameters.predictiveShare}%` }}
                />
              </div>
              <ul className={styles.parameterLegend}>
                <li>
                  <span
                    className={styles.legendPreventive}
                    aria-hidden="true"
                  />{" "}
                  Preventivo
                  <strong>
                    {formatPercent(plan.parameters.preventiveShare)}
                  </strong>
                </li>
                <li>
                  <span
                    className={styles.legendCorrective}
                    aria-hidden="true"
                  />{" "}
                  Correctivo
                  <strong>
                    {formatPercent(plan.parameters.correctiveShare)}
                  </strong>
                </li>
                <li>
                  <span
                    className={styles.legendPredictive}
                    aria-hidden="true"
                  />{" "}
                  Predictivo
                  <strong>
                    {formatPercent(plan.parameters.predictiveShare)}
                  </strong>
                </li>
                <li>
                  <span className={styles.legendCoverage} aria-hidden="true" />{" "}
                  Cobertura
                  <strong>
                    {formatPercent(plan.parameters.systemCoverage)}
                  </strong>
                </li>
                <li>
                  <span className={styles.legendCoverage} aria-hidden="true" />{" "}
                  Total solicitado
                  <strong>{plan.parameters.totalTasks}</strong>
                </li>
              </ul>
            </div>
          </section>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>
                  Revisión y observaciones
                </h2>
                <p className={sharedStyles.panelSubtitle}>
                  Historial ordenado del más reciente.
                </p>
              </div>
              <MessageSquareText size={17} aria-hidden="true" />
            </div>
            <div className={sharedStyles.panelBody}>
              {plan.reviews.length === 0 ? (
                <p className="hint">
                  Este plan aún no tiene revisión registrada.
                </p>
              ) : (
                <ul className={styles.reviewTimeline}>
                  {plan.reviews.map((review) => (
                    <li key={review.id}>
                      <span
                        className={
                          review.decision === "aprobar"
                            ? styles.reviewDotApprove
                            : styles.reviewDotReject
                        }
                        aria-hidden="true"
                      />
                      <div>
                        <div className={styles.reviewLine}>
                          <strong>{review.reviewerName}</strong>
                          <Badge
                            tone={
                              review.decision === "aprobar"
                                ? "success"
                                : "danger"
                            }
                          >
                            {review.decision === "aprobar"
                              ? "Aprobó"
                              : "Pidió ajustes"}
                          </Badge>
                        </div>
                        <p>{review.observations}</p>
                        <small>{formatDateTime(review.createdAt)}</small>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {latestReview?.decision === "rechazar" &&
              plan.status === "rechazado" ? (
                <p className={styles.reviewCallout}>
                  El plan requiere una nueva propuesta del técnico con los
                  criterios indicados.
                </p>
              ) : null}
            </div>
          </section>

          <section className={sharedStyles.panel}>
            <div className={sharedStyles.panelHeader}>
              <div>
                <h2 className={sharedStyles.panelTitle}>Asignación</h2>
                <p className={sharedStyles.panelSubtitle}>
                  Operarios responsables de la ejecución.
                </p>
              </div>
              <UserCheck size={17} aria-hidden="true" />
            </div>
            <div className={sharedStyles.panelBody}>
              {plan.assignedOperators.length === 0 ? (
                <p className="hint">
                  Plan pendiente de asignación a operarios.
                </p>
              ) : (
                <ul className={styles.operatorList}>
                  {plan.assignedOperators.map((operator) => (
                    <li key={operator.id}>
                      <Avatar name={operator.name} soft />
                      <div>
                        <strong>{operator.name}</strong>
                        <small>
                          Asignado el {formatDate(operator.assignedAt)}
                        </small>
                      </div>
                      <Badge tone="info">
                        {
                          plan.tasks.filter(
                            (task) => task.assigneeId === operator.id,
                          ).length
                        }{" "}
                        tareas
                      </Badge>
                    </li>
                  ))}
                </ul>
              )}
              {hasPermission("plans.assign") && plan.status === "aprobado" ? (
                <Button
                  variant="subtle"
                  fullWidth
                  onClick={() => setAssignOpen(true)}
                  icon={<UserCheck size={15} aria-hidden="true" />}
                  data-print-hide
                >
                  Asignar operarios
                </Button>
              ) : null}
            </div>
          </section>
        </aside>
      </div>

      <Note>
        La edición posterior, las transiciones definitivas y la posibilidad de
        aprobar por técnico o jefe de planta siguen pendientes de confirmación.
        Esta vista sólo refleja el estado devuelto por el servicio demostrativo.
      </Note>

      <div className="print-only">
        <PrintFooter />
      </div>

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
