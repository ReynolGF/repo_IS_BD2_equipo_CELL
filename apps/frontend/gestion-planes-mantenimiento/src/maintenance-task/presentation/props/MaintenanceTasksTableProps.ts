import type { Dispatch, SetStateAction } from "react";
import type { MaintenanceTask } from "../../domain/models/entities/MaintenanceTask";

export interface MaintenanceTasksTableProps {
  tasks: MaintenanceTask[];
  setUpdateMaintenanceTaskPopUp: Dispatch<SetStateAction<boolean>>;
}
