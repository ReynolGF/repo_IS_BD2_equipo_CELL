import { Badge } from "#/shared/components/Badge";
import { DataTable } from "#/shared/components/DataTable";
import type { Column } from "#/shared/components/DataTable";
import {
  CriticalityBadge,
  InterventionResultBadge,
  TaskTypeBadge,
} from "#/shared/components/DomainBadge";
import { formatDate } from "#/shared/utils/formatDate";
import type { Plan, PlanTask } from "../../domain/entities/plan";
import sharedStyles from "#/shared/styles/components.module.css";
import styles from "../styles/planes.module.css";

interface PlanTasksPanelProps {
  plan: Plan;
  canViewAssignments: boolean;
  onSelectTask: (taskId: string) => void;
}

function buildTaskColumns(canViewAssignments: boolean): Column<PlanTask>[] {
  return [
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
    ...(canViewAssignments
      ? [
          {
            key: "assignee",
            header: "Responsable",
            accessor: (task: PlanTask) => task.assigneeName ?? "",
            sortable: true,
            render: (task: PlanTask) =>
              task.assigneeName ?? (
                <span className={styles.muted}>Sin asignar</span>
              ),
          } satisfies Column<PlanTask>,
        ]
      : []),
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
}

export function PlanTasksPanel({
  plan,
  canViewAssignments,
  onSelectTask,
}: PlanTasksPanelProps) {
  return (
    <section className={sharedStyles.panel}>
      <div className={sharedStyles.panelHeader}>
        <div>
          <h2 className={sharedStyles.panelTitle}>Tareas incluidas</h2>
          <p className={sharedStyles.panelSubtitle}>
            Toca una tarea para ver su detalle. Contenido, clasificación y
            registro de ejecución del plan.
          </p>
        </div>
        <Badge tone="neutral">{plan.tasks.length} tareas</Badge>
      </div>
      <div className={sharedStyles.panelBody} style={{ paddingTop: 12 }}>
        <DataTable
          rows={plan.tasks}
          columns={buildTaskColumns(canViewAssignments)}
          getRowId={(task) => task.taskId}
          caption={`Tareas del plan ${plan.code}`}
          emptyMessage="El plan no contiene tareas."
          onRowClick={(task) => onSelectTask(task.taskId)}
        />
      </div>
    </section>
  );
}
