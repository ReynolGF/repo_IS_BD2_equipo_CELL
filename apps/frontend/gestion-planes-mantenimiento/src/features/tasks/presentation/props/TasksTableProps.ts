import type { Dispatch, SetStateAction } from "react";
import type { Task } from "../../domain/models/entities/Task";

export interface TasksTableProps {
  tasks: Task[];
  setUpdateTaskPopUp: Dispatch<SetStateAction<boolean>>;
}
