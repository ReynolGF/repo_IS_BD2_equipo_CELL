import { useState } from "react";
import { DataTable } from "../../../shared/presentation/components/DataTable.tsx";
import { SeverityTag } from "../../../shared/presentation/components/SeverityTag.tsx";
import type { MaintenanceTasksTableProps } from "../props/MaintenanceTasksTableProps.ts";
import type { MaintenanceTask } from "../../domain/models/entities/MaintenanceTask.ts";
import { useDeleteMaintenanceTask } from "../hooks/useDeleteMaintenanceTask.ts";

export const MaintenanceTasksTable = ({
  tasks,
  setUpdateMaintenanceTaskPopUp,
}: MaintenanceTasksTableProps) => {
  const [sort, setSort] = useState({ key: "id", asc: true });
  const delteUser = useDeleteMaintenanceTask();
  const handleCreate = () => setUpdateMaintenanceTaskPopUp(true);
  const handleDelete = () => {
    return;
  };

  return (
    <DataTable
      columns={[
        { key: "id", label: "ID" },
        { key: "name", label: "TAREA" },
        { key: "line", label: "LÍNEA" },
        { key: "system", label: "SISTEMA / EQUIPO" },
        { key: "type", label: "TIPO" },
        { key: "severity", label: "CRITICIDAD" },
        { key: "author", label: "TÉCNICO CREADOR" },
        { key: "timesExecuted", label: "EJECUCIONES" },
        { key: "actions", label: "ACCIONES" },
      ]}
      rows={tasks}
      sort={sort}
      setSort={setSort}
      empty="No hay tareas que coincidan con la búsqueda."
      render={(task: MaintenanceTask) => (
        <tr key={task.id}>
          <td className="plan-id">{task.id}</td>
          <td>
            <strong>{task.name}</strong>
            <small className="cell-hint">{task.duration} min estimados</small>
          </td>
          <td>{task.line}</td>
          <td>{task.system}</td>
          <td>{task.type}</td>
          <td>
            <SeverityTag value={task.severity} />
          </td>
          <td>{task.author}</td>
          <td>{task.timesExecuted}</td>
          <td>
            <div className="row-actions">
              <button onClick={handleCreate}>Editar</button>
              <button className="danger-link" onClick={handleDelete}>
                Eliminar
              </button>
            </div>
          </td>
        </tr>
      )}
    />
  );
};
