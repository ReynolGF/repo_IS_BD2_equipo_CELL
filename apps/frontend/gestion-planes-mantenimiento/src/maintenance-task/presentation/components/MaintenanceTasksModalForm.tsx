import { useState } from "react";
import type { MaintenanceTask } from "../../domain/models/entities/MaintenanceTask";
import type { MaintenanceTasksModalFormProps } from "../props/MaintenanceTasksModalFormProps";

const lines = [
  { id: "1", name: "Línea 1" },
  { id: "2", name: "Línea 2" },
  { id: "3", name: "Línea 3" },
];
const systems = [
  "Sistema A",
  "Sistema B",
  "Sistema C",
  "Sistema D",
  "Sistema E",
  "Sistema F",
];
const technicians = [
  { id: "1", name: "Juan Pérez" },
  { id: "2", name: "María López" },
  { id: "3", name: "Carlos García" },
  { id: "4", name: "Ana Martínez" },
  { id: "5", name: "Luis Fernández" },
];

export const MaintenanceTasksModalForm = ({
  submitType,
}: MaintenanceTasksModalFormProps) => {
  const [taskName, setTaskName] = useState("");
  const [line, setLine] = useState("");
  const [system, setSystem] = useState("");
  const [type, setType] = useState("");
  const [severity, setSeverity] = useState("");
  const [duration, setDuration] = useState(0);
  const [author, setAuthor] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submitType === "create") {
      // Lógica para crear una nueva tarea de mantenimiento
      console.log("Creando tarea de mantenimiento:", {
        taskName,
        line,
        system,
        type,
        severity,
        duration,
        author,
      });
      return;
    }
    if (submitType === "update") {
      // Lógica para actualizar una tarea de mantenimiento existente
      console.log("Actualizando tarea de mantenimiento:");
    }
  };

  return (
    <form onSubmit={handleSubmit} className="maintenance-task-form">
      <label>
        Nombre de la tarea
        <input
          value={taskName}
          onChange={(event) => setTaskName(event.target.value)}
          required
          placeholder="Ej. Inspeccionar sello de bomba"
        />
      </label>

      <div className="form-row">
        <label>
          Línea
          <select
            value={line}
            onChange={(event) => setLine(event.target.value)}
            required
          >
            {lines.map((item) => (
              <option key={item.id}>{item.name}</option>
            ))}
          </select>
        </label>
        <label>
          Sistema o equipo
          <select
            value={system}
            onChange={(event) => setSystem(event.target.value)}
            required
          >
            {systems.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
        </label>
      </div>

      <div className="form-row">
        <label>
          Tipo de mantenimiento
          <select
            value={type}
            onChange={(event) =>
              setType(event.target.value as MaintenanceTask["type"])
            }
          >
            <option>Preventivo</option>
            <option>Correctivo</option>
            <option>Predictivo</option>
          </select>
        </label>
        <label>
          Nivel de criticidad
          <select
            value={severity}
            onChange={(event) =>
              setSeverity(event.target.value as MaintenanceTask["severity"])
            }
          >
            <option>Alta</option>
            <option>Media</option>
            <option>Baja</option>
          </select>
        </label>
      </div>

      <div className="form-row">
        <label>
          Duración estimada (minutos)
          <input
            type="number"
            min="1"
            value={duration}
            onChange={(event) => setDuration(Number(event.target.value))}
            required
          />
        </label>
        <label>
          Técnico creador
          <select
            value={author}
            onChange={(event) => setAuthor(event.target.value)}
            required
          >
            {technicians.map((technician) => (
              <option key={technician.id}>{technician.name}</option>
            ))}
          </select>
        </label>
      </div>

      {error && <div className="form-error">{error}</div>}
    </form>
  );
};
