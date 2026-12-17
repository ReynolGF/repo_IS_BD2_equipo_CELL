/**
 * Formulario para registrar una intervención sobre la tarea seleccionada: resultado (`conforme`, `con-observaciones`, `no-ejecutada`) y notas obligatorias.
 */

import { CheckCircle2, CircleAlert, CircleSlash2, Loader2, Save } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { Button } from "#/shared/components/Button";
import {
  CriticalityBadge,
  InterventionResultBadge,
  TaskTypeBadge,
} from "#/shared/components/DomainBadge";
import { INTERVENTION_RESULT_LABELS } from "#/shared/types/domain";
import type { InterventionResult } from "#/shared/types/domain";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { fieldError, validateForm } from "#/shared/validations/validateSchema";
import { recordInterventionSchema } from "../../application/schemas/execution.schemas";
import type { ExecutionPlan, ExecutionTask } from "../../domain/entities/executionPlan";
import { useRecordIntervention } from "../hooks/useRecordIntervention";
import styles from "../styles/execution.module.css";

const resultOptions: Array<{
  value: InterventionResult;
  icon: typeof CheckCircle2;
  description: string;
}> = [
  {
    value: "conforme",
    icon: CheckCircle2,
    description: "La tarea cumple el criterio.",
  },
  {
    value: "con-observaciones",
    icon: CircleAlert,
    description: "Requiere seguimiento o reinspección.",
  },
  {
    value: "no-ejecutada",
    icon: CircleSlash2,
    description: "No fue posible ejecutarla.",
  },
];

interface InterventionFormProps {
  plan: ExecutionPlan;
  task: ExecutionTask;
  onRecorded?: () => void;
}

/**
 * Formulario de intervención.
 *
 * @param props - `plan`, `task` y `onRecorded`.
 * Valida con `recordInterventionSchema` y usa `useRecordIntervention`. Se deshabilita si el plan está completado o la tarea ya tiene una intervención `conforme`; en otros casos permite registrar nuevas intervenciones (el backend admite varias por tarea).
 */
export function InterventionForm({
  plan,
  task,
  onRecorded,
}: InterventionFormProps) {
  const mutation = useRecordIntervention();
  const pushToast = useToastStore((state) => state.push);
  const [result, setResult] = useState<InterventionResult>("conforme");
  const [notes, setNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);

  // El backend permite varias intervenciones por tarea (p. ej. parcial y luego cumplida).
  const formDisabled =
    plan.status === "completado" ||
    (task.completed && task.result === "conforme");

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const validation = validateForm(recordInterventionSchema, {
      planId: plan.id,
      taskId: task.id,
      result,
      notes,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await mutation.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Intervención registrada",
        description: `«${task.title}» quedó confirmada en el plan ${plan.code}.`,
      });
      setNotes("");
      setResult("conforme");
      onRecorded?.();
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  };

  return (
    <div className={styles.taskPanel}>
      <header className={styles.taskPanelHeader}>
        <div>
          <span className={styles.taskEyebrow}>Tarea seleccionada</span>
          <h2>{task.title}</h2>
          <p>{task.equipmentName}</p>
        </div>
        <div className={styles.taskBadges}>
          <TaskTypeBadge type={task.type} />
          <CriticalityBadge criticality={task.criticality} />
        </div>
      </header>

      {task.completed ? (
        <div className={styles.readOnlyBox}>
          <div className={styles.readOnlyTop}>
            <InterventionResultBadge result={task.result ?? "conforme"} />
            {task.completedAt ? (
              <span>{formatDateTime(task.completedAt)}</span>
            ) : null}
          </div>
          <p>{task.notes || "Sin notas registradas."}</p>
          <p className={styles.readOnlyHint}>
            {formDisabled
              ? "La tarea ya tiene una intervención conforme registrada."
              : "Esta tarea tiene una intervención previa. Puedes registrar una nueva intervención para actualizar el resultado."}
          </p>
        </div>
      ) : null}

      {!formDisabled ? (
        <form
          className={styles.interventionForm}
          onSubmit={handleSubmit}
          noValidate
        >
          <fieldset className={styles.resultFieldset}>
            <legend className="label">Resultado de la intervención</legend>
            <div className={styles.resultOptions}>
              {resultOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <button
                    key={option.value}
                    type="button"
                    className={[
                      styles.resultOption,
                      result === option.value ? styles.resultActive : undefined,
                    ]
                      .filter(Boolean)
                      .join(" ")}
                    onClick={() => {
                      setResult(option.value);
                      clearFieldError("result");
                    }}
                    aria-pressed={result === option.value}
                  >
                    <Icon size={17} aria-hidden="true" />
                    <span>
                      <strong>
                        {INTERVENTION_RESULT_LABELS[option.value]}
                      </strong>
                      <small>{option.description}</small>
                    </span>
                  </button>
                );
              })}
            </div>
            {fieldError(fieldErrors, "result") ? (
              <p className="errorText" role="alert">
                {fieldError(fieldErrors, "result")}
              </p>
            ) : null}
          </fieldset>

          <div className="field">
            <label className="label" htmlFor="intervention-notes">
              Notas de ejecución <span className="required">*</span>
            </label>
            <textarea
              id="intervention-notes"
              className="textarea"
              value={notes}
              onChange={(event) => {
                setNotes(event.target.value);
                clearFieldError("notes");
              }}
              placeholder="Registra el hallazgo, la acción realizada y el criterio de aceptación…"
              required
              aria-invalid={Boolean(fieldError(fieldErrors, "notes"))}
              aria-describedby={
                fieldError(fieldErrors, "notes")
                  ? "intervention-notes-error"
                  : undefined
              }
            />
            {fieldError(fieldErrors, "notes") ? (
              <span
                id="intervention-notes-error"
                className="errorText"
                role="alert"
              >
                {fieldError(fieldErrors, "notes")}
              </span>
            ) : (
              <span className="hint">
                Máximo 1000 caracteres. Los datos del formulario se conservan si
                el servidor rechaza la operación.
              </span>
            )}
          </div>

          {error ? (
            <p className="errorText" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Save size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending
              ? "Guardando intervención…"
              : "Guardar intervención"}
          </Button>
        </form>
      ) : null}
    </div>
  );
}
