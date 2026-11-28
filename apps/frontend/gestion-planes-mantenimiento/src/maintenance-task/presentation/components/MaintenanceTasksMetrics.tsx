import { Metric } from "../../../shared/presentation/components/Metric";
import type { MaintenanceTasksMetricsProps } from "../props/MaintenanceTaksMetricsProps";

export const MaintenanceTasksMetrics = ({
  tasks,
}: MaintenanceTasksMetricsProps) => {
  return (
    <section className="metric-grid metric-grid-compact mb-4 grid grid-cols-4 gap-3.5 max-[1240px]:grid-cols-2 max-[720px]:gap-2.5 max-[520px]:grid-cols-1">
      <Metric
        label="Tareas del banco"
        value={String(tasks.length).padStart(2, "0")}
        hint={`${tasks.filter((task) => task.severity === "Alta").length} de criticidad alta`}
        color="mint"
      />
      <Metric
        label="Preventivas"
        value={String(
          tasks.filter((task) => task.type === "Preventivo").length,
        ).padStart(2, "0")}
        hint="Rutinas programadas"
        color="blue"
      />
      <Metric
        label="Correctivas"
        value={String(
          tasks.filter((task) => task.type === "Correctivo").length,
        ).padStart(2, "0")}
        hint="Intervenciones por falla"
        color="yellow"
      />{" "}
      <Metric
        label="Predictivas"
        value={String(
          tasks.filter((task) => task.type === "Predictivo").length,
        ).padStart(2, "0")}
        hint="Intervenciones basadas en datos"
        color="coral"
      />
    </section>
  );
};
