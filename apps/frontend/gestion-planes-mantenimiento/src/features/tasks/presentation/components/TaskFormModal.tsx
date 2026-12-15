import { CopyCheck, Loader2, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSystems } from "#/features/systems/presentation/hooks/useSystems";
import { useCreateTask } from "../hooks/useCreateTask";
import { Button } from "#/shared/components/Button";
import { Note } from "#/shared/components/Note";
import { Modal } from "#/shared/components/Modal";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import styles from "../styles/tasks.module.css";
import type { MaintenanceType } from "../../domain/models/MaintenanceType";
import type { Criticality } from "#/shared/types/domain";

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
}

export function TaskFormModal({ open, onClose }: TaskFormModalProps) {
  const systems = useSystems(open);
  const createTask = useCreateTask();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [systemId, setSystemId] = useState("");
  const [type, setType] = useState<MaintenanceType>("preventive");
  const [criticality, setCriticality] = useState<Criticality>("medium");
  const [lineId, setLineId] = useState<string>("");
  const [duration, setDuration] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const systemsList = systems.data ?? [];

  const selectedSystem = systemsList.find((item) => item.id === systemId);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setDescription("");
    setType("preventive");
    setCriticality("medium");
    setError(null);
    setSystemId(systemsList[0]?.id ?? "");
    setLineId("");
    setDuration(0);
    createTask.reset();
  }, [open, systems.isSuccess]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!systemId) {
      setError("Selecciona el sistema o equipo asociado a la tarea.");
      return;
    }

    try {
      await createTask.mutateAsync({
        title,
        description,
        systemId,
        type,
        criticality,
        lineId,
        duration,
      });
      onClose();
    } catch (submitError) {
      setError(getErrorMessage(submitError));
    }
  };

  const errorMessage = error;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Incorporar tarea"
      description="Registra la tarea y clasifícala según sistema/equipo, tipo y criticidad."
      wide
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={createTask.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="create-task-form"
            disabled={createTask.isPending}
            icon={
              createTask.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Plus size={16} aria-hidden="true" />
              )
            }
          >
            {createTask.isPending ? "Guardando…" : "Crear tarea"}
          </Button>
        </>
      }
    >
      <form
        id="create-task-form"
        className={styles.modalForm}
        onSubmit={handleSubmit}
      >
        <div className="formGrid">
          <div className="field formGridFull">
            <label className="label" htmlFor="task-title">
              Título de la tarea <span className="required">*</span>
            </label>
            <input
              id="task-title"
              className="input"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Ej. Inspección de rodamientos"
              required
            />
          </div>

          <div className="field formGridFull">
            <label className="label" htmlFor="task-description">
              Descripción <span className="required">*</span>
            </label>
            <textarea
              id="task-description"
              className="textarea"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe el alcance, el criterio de aceptación y el equipo implicado…"
              required
            />
          </div>

          <div className="field formGridFull">
            <label className="label" htmlFor="task-equipment">
              Sistema o equipo <span className="required">*</span>
            </label>
            <select
              id="task-equipment"
              className="select"
              value={systemId}
              onChange={(event) => setSystemId(event.target.value)}
              required
            >
              <option value="">Selecciona un elemento</option>
              {systemsList.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.lineName}
                </option>
              ))}
            </select>
            <span className="hint">
              Sólo se listan equipos de líneas autorizadas para tu perfil.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="task-type">
              Tipo <span className="required">*</span>
            </label>
            <select
              id="task-type"
              className="select"
              value={type}
              onChange={(event) =>
                setType(event.target.value as MaintenanceType)
              }
            >
              <option value="preventivo">Preventivo</option>
              <option value="correctivo">Correctivo</option>
              <option value="predictivo">Predictivo</option>
            </select>
          </div>

          <div className="field">
            <label className="label" htmlFor="task-criticality">
              Criticidad <span className="required">*</span>
            </label>
            <select
              id="task-criticality"
              className="select"
              value={criticality}
              onChange={(event) =>
                setCriticality(event.target.value as Criticality)
              }
            >
              <option value="baja">Baja</option>
              <option value="media">Media</option>
              <option value="alta">Alta</option>
            </select>
          </div>
        </div>
        <div className={styles.duplicateBox} aria-live="polite">
          <CopyCheck
            size={17}
            aria-hidden="true"
            className={styles.uniqueIcon}
          />
          <div>
            <strong>Sin coincidencias exactas</strong>
            <p>
              Se compara el título normalizado con el equipo seleccionado. El
              servidor conserva la decisión final sobre duplicados.
            </p>
          </div>
        </div>
        {selectedSystem ? (
          <p className="hint">
            Se registrará en {selectedSystem.lineName} · {selectedSystem.name}.
          </p>
        ) : null}
        {errorMessage ? (
          <p className="errorText" role="alert">
            {errorMessage}
          </p>
        ) : null}
        <Note>
          La política completa de duplicidad y resolución de falsos positivos
          aún no está definida. El formulario bloquea coincidencias exactas para
          evitar registros silenciosos.
        </Note>
      </form>
    </Modal>
  );
}
