import type { MaintenanceTask } from "../../domain/models/entities/MaintenanceTask.ts";
import { MaintenanceTasksMetrics } from "../components/MaintenanceTasksMetrics.tsx";
import { useMaintenanceTasks } from "../hooks/useMaintenanceTasks.ts";
import { MaintenanceTasksPanel } from "../components/MaintenanceTasksPanel.tsx";

export const MaintenanceTasksPage = () => {
  const { data: tasks } = useMaintenanceTasks();

  const visibleTasks: MaintenanceTask[] = tasks || []; // Replace with actual filtering logic
  return (
    <>
      <MaintenanceTasksMetrics tasks={visibleTasks} />
      <MaintenanceTasksPanel tasks={visibleTasks} />
    </>
  );
};
