/**
 * Modal de alta/edición de tareas; carga los equipos con `useSystems(true, false)`, valida con Zod y usa `useCreateTask`/`useUpdateTask`.
 */

import { Loader2, Plus, Save } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useSystems } from "#/features/systems/presentation/hooks/systemHooks";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import {
  CRITICALITY_LABELS,
  TASK_TYPE_LABELS,
  type Criticality,
  type TaskType,
} from "#/shared/types/domain";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import {
  createTaskSchema,
  updateTaskSchema,
} from "../../application/schemas/task.schemas";
import type { Task } from "../../domain/models/entities/Task";
import { useCreateTask, useUpdateTask } from "../hooks/taskHooks";

interface TaskFormModalProps {
  open: boolean;
  task?: Task | null;
  onClose: () => void;
}

const TASK_TYPES: TaskType[] = ["preventive", "corrective", "predictive"];
const CRITICALITIES: Criticality[] = ["low", "medium", "high"];

/**
 * Formulario modal de tarea.
 *
 * @param props - `open`, `task` opcional y `onClose`.
 * El selector de sistema incluye todos los equipos visibles; el hint aclara que un técnico puede crear tareas sobre cualquier equipo, igual que el backend.
 */
export function TaskFormModal({ open, task, onClose }: TaskFormModalProps) {
  if (!open) return null;
  return <TaskFormContent task={task} onClose={onClose} />;
}

function TaskFormContent({
  task,
  onClose,
}: {
  task?: Task | null;
  onClose: () => void;
}) {
  const systems = useSystems(true, false);
  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [description, setDescription] = useState(task?.description ?? "");
  const [systemId, setSystemId] = useState<string | null>(
    task ? task.systemId : null,
  );
  const [type, setType] = useState<TaskType>(task?.type ?? "preventive");
  const [criticality, setCriticality] = useState<Criticality>(
    task?.criticality ?? "medium",
  );

  const systemsList = systems.data ?? [];
  // `null` significa "seguir el primer sistema disponible" al crear.
  const resolvedSystemId = systemId ?? systemsList[0]?.id ?? "";
  const selectedSystem = systemsList.find((item) => item.id === resolvedSystemId);
  const isEditing = Boolean(task);
  const isPending = createTask.isPending || updateTask.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (task) {
      const validation = validateForm(updateTaskSchema, {
        id: task.id,
        description,
        systemId: resolvedSystemId,
        type,
        criticality,
      });
      if (!validation.success) {
        setFieldErrors(validation.errors);
        return;
      }
      setFieldErrors({});
      try {
        await updateTask.mutateAsync(validation.data);
        pushToast({
          tone: "success",
          title: "Tarea actualizada",
          description: "Los cambios se guardaron correctamente.",
        });
        onClose();
      } catch (submitError) {
        setFormError(getErrorMessage(submitError));
      }
      return;
    }

    const validation = validateForm(createTaskSchema, {
      description,
      systemId: resolvedSystemId,
      type,
      criticality,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await createTask.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Tarea creada",
        description: "La tarea quedó registrada en el catálogo.",
      });
      onClose();
    } catch (submitError) {
      setFormError(getErrorMessage(submitError));
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={isEditing ? "Editar tarea" : "Incorporar tarea"}
      description={
        isEditing
          ? "Modifica la descripción, el equipo, el tipo o la criticidad de la tarea."
          : "Registra la tarea y clasifícala según sistema/equipo, tipo y criticidad."
      }
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="create-task-form"
            disabled={isPending}
            icon={
              isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : isEditing ? (
                <Save size={16} aria-hidden="true" />
              ) : (
                <Plus size={16} aria-hidden="true" />
              )
            }
          >
            {isPending
              ? "Guardando…"
              : isEditing
                ? "Guardar cambios"
                : "Crear tarea"}
          </Button>
        </>
      }
    >
      <form
        id="create-task-form"
        className="formStack"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="formGrid">
          <FormField
            id="task-description"
            label="Descripción"
            required
            wide
            error={fieldErrors.description}
            hint={`Entre 3 y 500 caracteres (${description.trim().length}/500).`}
          >
            <textarea
              id="task-description"
              className="textarea"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                clearFieldError("description");
              }}
              placeholder="Describe la tarea, el alcance y el criterio de aceptación…"
              required
              aria-invalid={Boolean(fieldErrors.description)}
            />
          </FormField>

          <FormField
            id="task-equipment"
            label="Sistema o equipo"
            required
            wide
            error={fieldErrors.systemId}
            hint="Se listan todos los equipos registrados: el backend permite crear tareas sobre cualquier equipo."
          >
            <select
              id="task-equipment"
              className="select"
              value={resolvedSystemId}
              onChange={(event) => {
                setSystemId(event.target.value);
                clearFieldError("systemId");
              }}
              required
              aria-invalid={Boolean(fieldErrors.systemId)}
            >
              <option value="">Selecciona un elemento</option>
              {systemsList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.lineName}
                </option>
              ))}
            </select>
          </FormField>

          <FormField id="task-type" label="Tipo" required error={fieldErrors.type}>
            <select
              id="task-type"
              className="select"
              value={type}
              onChange={(event) => {
                setType(event.target.value as TaskType);
                clearFieldError("type");
              }}
              aria-invalid={Boolean(fieldErrors.type)}
            >
              {TASK_TYPES.map((option) => (
                <option key={option} value={option}>
                  {TASK_TYPE_LABELS[option]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="task-criticality"
            label="Criticidad"
            required
            error={fieldErrors.criticality}
          >
            <select
              id="task-criticality"
              className="select"
              value={criticality}
              onChange={(event) => {
                setCriticality(event.target.value as Criticality);
                clearFieldError("criticality");
              }}
              aria-invalid={Boolean(fieldErrors.criticality)}
            >
              {CRITICALITIES.map((option) => (
                <option key={option} value={option}>
                  {CRITICALITY_LABELS[option]}
                </option>
              ))}
            </select>
          </FormField>
        </div>

        {selectedSystem ? (
          <p className="hint">
            Se registrará en {selectedSystem.lineName} · {selectedSystem.name}.
          </p>
        ) : null}
        {formError ? (
          <p className="errorText" role="alert">
            {formError}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
