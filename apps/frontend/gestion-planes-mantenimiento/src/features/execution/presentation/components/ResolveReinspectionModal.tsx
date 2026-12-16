/**
 * Modal para que un técnico registre el resultado manual de una reinspección (`confirmado`, `corregido` o `descartado`).
 */

import { Check, Loader2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { Note } from "#/shared/components/Note";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { resolveReinspectionSchema } from "../../application/schemas/execution.schemas";
import {
  MANUAL_RESULT_LABELS,
  type CompatManualResult,
  type ExecutionPlan,
  type ExecutionReinspection,
} from "../../domain/entities/executionPlan";
import { useResolveReinspection } from "../hooks/useResolveReinspection";
import styles from "../styles/execution.module.css";

interface ResolveReinspectionModalProps {
  open: boolean;
  plan: ExecutionPlan | null;
  reinspection: ExecutionReinspection | null;
  onClose: () => void;
}

const MANUAL_RESULTS: CompatManualResult[] = [
  "confirmed",
  "corrected",
  "discarded",
];

/**
 * Resolución de reinspección.
 *
 * @param props - `open`, `plan` (opcional), `reinspection` y `onClose`.
 * Valida con `resolveReinspectionSchema` y usa `useResolveReinspection`.
 */
export function ResolveReinspectionModal({
  open,
  plan,
  reinspection,
  onClose,
}: ResolveReinspectionModalProps) {
  if (!open) return null;
  return (
    <ResolveReinspectionContent
      key={reinspection?.id ?? "none"}
      plan={plan}
      reinspection={reinspection}
      onClose={onClose}
    />
  );
}

function ResolveReinspectionContent({
  plan,
  reinspection,
  onClose,
}: {
  plan: ExecutionPlan | null;
  reinspection: ExecutionReinspection | null;
  onClose: () => void;
}) {
  const mutation = useResolveReinspection();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [manualResult, setManualResult] =
    useState<CompatManualResult>("confirmed");

  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reinspection) return;
    setFormError(null);
    const validation = validateForm(resolveReinspectionSchema, {
      reinspectionId: reinspection.id,
      manualResult,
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
        title: "Reinspección resuelta",
        description: `Se registró «${MANUAL_RESULT_LABELS[manualResult]}» en la solicitud de ${reinspection.planCode ?? plan?.code ?? "plan"}.`,
      });
      onClose();
    } catch (caught) {
      setFormError(getErrorMessage(caught));
    }
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Resolver reinspección"
      description="Registra el resultado manual de la reinspección."
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={mutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            form="resolve-reinspection-form"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Check size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending ? "Resolviendo…" : "Registrar resultado"}
          </Button>
        </>
      }
    >
      {reinspection ? (
        <form
          id="resolve-reinspection-form"
          className={styles.modalForm}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className={styles.modalPlan}>
            <span>
              {reinspection.planCode ?? plan?.code ?? reinspection.planId}
            </span>
            <strong>{reinspection.operatorName ?? "Operario"}</strong>
            <small>
              Solicitud creada el {formatDateTime(reinspection.createdAt)}
            </small>
          </div>

          <div className={styles.readOnlyBox}>
            <strong>Motivo de la solicitud</strong>
            <p>{reinspection.reason}</p>
            {reinspection.supportTechnicianName ? (
              <p className={styles.readOnlyHint}>
                Apoyo asignado: {reinspection.supportTechnicianName}
              </p>
            ) : null}
          </div>

          <FormField
            id="reinspection-manual-result"
            label="Resultado manual"
            required
            error={fieldErrors.manualResult}
          >
            <select
              id="reinspection-manual-result"
              className="select"
              value={manualResult}
              onChange={(event) => {
                setManualResult(event.target.value as CompatManualResult);
                clearFieldError("manualResult");
              }}
              aria-invalid={Boolean(fieldErrors.manualResult)}
            >
              {MANUAL_RESULTS.map((value) => (
                <option key={value} value={value}>
                  {MANUAL_RESULT_LABELS[value]}
                </option>
              ))}
            </select>
          </FormField>

          {errorMessage ? (
            <p className="errorText" role="alert">
              {errorMessage}
            </p>
          ) : null}

          <Note>
            El backend marca la reinspección como atendida y guarda el resultado
            manual seleccionado. El cierre definitivo y el SLA siguen
            pendientes.
          </Note>
        </form>
      ) : null}
    </Modal>
  );
}
