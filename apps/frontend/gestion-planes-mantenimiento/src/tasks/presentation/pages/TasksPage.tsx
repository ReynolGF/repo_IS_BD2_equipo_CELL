import type { Task } from "../../domain/models/entities/Task.ts";
import { TasksMetrics } from "../components/TasksMetrics.tsx";
import { useTasks } from "../hooks/useTasks.ts";
import { TasksPanel } from "../components/TasksPanel.tsx";

export const TasksPage = () => {
  const { data: tasks } = useTasks();

  const visibleTasks: Task[] = tasks || []; // Replace with actual filtering logic
  return (
    <>
      <TasksMetrics tasks={visibleTasks} />
      <TasksPanel tasks={visibleTasks} />
    </>
  );
};
