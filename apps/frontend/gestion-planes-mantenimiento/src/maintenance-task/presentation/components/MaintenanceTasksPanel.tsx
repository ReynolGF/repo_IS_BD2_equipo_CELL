import { useState } from "react";
import { Plus } from "lucide-react";
import type { MaintenanceTasksPanelProps } from "../props/MaintenanceTasksPanelProps";
import { MaintenanceTasksTable } from "./MaintenanceTaksTable";
import { CreateMaintenanceTasksModal } from "./CreateMaintenanceTasksModal";
import { UpdateMaintenanceTasksModal } from "./UpdateMaintenanceTasksModal";

export const MaintenanceTasksPanel = ({
  tasks,
}: MaintenanceTasksPanelProps) => {
  const lines = [
    { id: "1", name: "Línea 1" },
    { id: "2", name: "Línea 2" },
    { id: "3", name: "Línea 3" },
  ];
  const [line, setLine] = useState("Todas las líneas");
  const [type, setType] = useState("Todos");
  const [severity, setSeverity] = useState("Todas");

  const [createMaintenanceTaskPopUp, setCreateMaintenanceTaskPopUp] =
    useState(false);
  const [updateMaintenanceTaskPopUp, setUpdateMaintenanceTaskPopUp] =
    useState(false);

  const filteredTasks = tasks.filter((task) => {
    const lineMatch = line === "Todas las líneas" || task.line === line;
    const typeMatch = type === "Todos" || task.type === type;
    const severityMatch = severity === "Todas" || task.severity === severity;
    return lineMatch && typeMatch && severityMatch;
  });

  return (
    <section className="panel">
      <div className="panel-toolbar tabs-toolbar">
        <div className="tabs">
          <button className="selected" type="button">
            Banco de tareas
            <span>{tasks.length}</span>
          </button>
        </div>
        <button
          className="button min-h-9.5 inline-flex items-center justify-center gap-1.75 rounded-full border border-line-strong px-4 text-[11.5px] font-semibold leading-none whitespace-nowrap transition hover:-translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:transform-none button-primary"
          onClick={() => setCreateMaintenanceTaskPopUp(true)}
        >
          <Plus size={12} />
          Agregar tarea
        </button>
      </div>
      <div className="filters">
        <label className="filter-field">
          Línea
          <select
            value={line}
            onChange={(event) => setLine(event.target.value)}
          >
            <option>Todas las líneas</option>
            {lines.map((item) => (
              <option key={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label className="filter-field">
          Tipo
          <select
            value={type}
            onChange={(event) => setType(event.target.value)}
          >
            <option>Todos</option>
            <option>Preventivo</option>
            <option>Correctivo</option>
            <option>Predictivo</option>
          </select>
        </label>
        <label className="filter-field">
          Criticidad
          <select
            value={severity}
            onChange={(event) => setSeverity(event.target.value)}
          >
            <option>Todas</option>
            <option>Alta</option>
            <option>Media</option>
            <option>Baja</option>
          </select>
        </label>
        <span className="filter-count">{filteredTasks.length} tareas</span>
      </div>
      <MaintenanceTasksTable
        tasks={filteredTasks}
        setUpdateMaintenanceTaskPopUp={setUpdateMaintenanceTaskPopUp}
      />

      {createMaintenanceTaskPopUp && (
        <CreateMaintenanceTasksModal
          close={() => setCreateMaintenanceTaskPopUp(false)}
        />
      )}
      {updateMaintenanceTaskPopUp && (
        <UpdateMaintenanceTasksModal
          taskName="Nombre de la tarea"
          close={() => setUpdateMaintenanceTaskPopUp(false)}
        />
      )}
    </section>
  );
};
