import { CopyCheck, Loader2, Plus } from "lucide-react";
import { useDeferredValue, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useSystem } from "#/sytems/presentation/hooks/useSystems";
import { useCreateTask } from "../hooks/useCreateTask";
import { Button } from "#/shared/components/Button";
import { Note } from "#/shared/components/Note";
import { Modal } from "#/shared/components/Modal";
import styles from "../styles/tasks.module.css";

interface TaskFormModalProps {
  open: boolean;
  onClose: () => void;
}

export function TaskFormModal({ open, onClose }: TaskFormModalProps) {
  const getSystem = useSystem();
  const createTask = useCreateTask();

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [systemId, setSystemId] = useState("");
  const [type, setType] = useState<"preventivo" | "correctivo" | "predictivo">(
    "preventivo",
  );
  const [criticality, setCriticality] = useState<"baja" | "media" | "alta">(
    "media",
  );
  const [error, setError] = useState<string | null>(null);

  const systems = getSystem.data;
  const selectedSystem = systems.find((item) => item.id === systemId);

  useEffect(() => {
    if (!open) return;
    setTitle("");
    setDescription("");
    setType("preventivo");
    setCriticality("media");
    setError(null);
    setSystemId(systems[0]?.id ?? "");
    createTask.reset();
  }, [open, getSystem.isSuccess]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    if (!systemId) {
      setError("Selecciona el sistema o equipo asociado a la tarea.");
      return;
    }

    await createTask.mutateAsync({
      title,
      description,
      systemId,
      type,
      criticality,
    });
    onClose();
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
              {systems.map((item) => (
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
                setType(
                  event.target.value as
                    "preventivo" | "correctivo" | "predictivo",
                )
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
                setCriticality(event.target.value as "baja" | "media" | "alta")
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
