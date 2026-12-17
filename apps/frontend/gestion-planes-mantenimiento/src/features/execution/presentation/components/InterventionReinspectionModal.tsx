/**
 * Modal para que el operario solicite una reinspección de su intervención, con motivo obligatorio y técnico de apoyo opcional.
 */

import { Loader2, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import {
  requestInterventionReinspectionSchema,
} from "../../application/schemas/execution.schemas";
import type { ExecutionIntervention } from "../../domain/entities/executionPlan";
import {
  useRequestInterventionReinspection,
} from "../hooks/useRequestInterventionReinspection";
import { useSupportTechnicians } from "../hooks/useSupportTechnicians";
import styles from "../styles/execution.module.css";

interface InterventionReinspectionModalProps {
  open: boolean;
  planId: string;
  intervention: ExecutionIntervention | null;
  onClose: () => void;
}

/**
 * Solicitud de reinspección.
 *
 * @param props - `open`, `planId`, `intervention` y `onClose`.
 * Carga candidatos con `useSupportTechnicians(planId)` y envía la solicitud con `useRequestInterventionReinspection`.
 */
export function InterventionReinspectionModal({
  open,
  planId,
  intervention,
  onClose,
}: InterventionReinspectionModalProps) {
  if (!open) return null;
  return (
    <InterventionReinspectionContent
      key={intervention?.id ?? "none"}
      planId={planId}
      intervention={intervention}
      onClose={onClose}
    />
  );
}

function InterventionReinspectionContent({
  planId,
  intervention,
  onClose,
}: {
  planId: string;
  intervention: ExecutionIntervention | null;
  onClose: () => void;
}) {
  const mutation = useRequestInterventionReinspection();
  const techniciansQuery = useSupportTechnicians(planId);
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [supportTechnicianId, setSupportTechnicianId] = useState("");
  const [reason, setReason] = useState("");

  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);
  const technicians = techniciansQuery.data ?? [];

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!intervention) return;
    setFormError(null);
    const validation = validateForm(requestInterventionReinspectionSchema, {
      interventionId: intervention.id,
      reason,
      ...(supportTechnicianId ? { supportTechnicianId } : {}),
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
        title: "Reinspección solicitada",
        description: `La solicitud quedó vinculada a la intervención de ${intervention.taskTitle}.`,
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
      title="Solicitar reinspección de la intervención"
      description="La solicitud queda asociada a esta intervención concreta."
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
            form="intervention-reinspection-form"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <RotateCcw size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending ? "Enviando…" : "Enviar solicitud"}
          </Button>
        </>
      }
    >
      {intervention ? (
        <form
          id="intervention-reinspection-form"
          className={styles.modalForm}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className={styles.modalPlan}>
            <span>{intervention.planCode}</span>
            <strong>{intervention.taskTitle}</strong>
            <small>
              {intervention.operatorName} ·{" "}
              {formatDateTime(intervention.createdAt)}
            </small>
          </div>

          <FormField
            id="intervention-reinspection-support"
            label="Técnico de apoyo (opcional)"
            error={fieldErrors.supportTechnicianId}
            hint="Se muestran los técnicos creadores o validadores del plan."
          >
            <select
              id="intervention-reinspection-support"
              className="select"
              value={supportTechnicianId}
              onChange={(event) => {
                setSupportTechnicianId(event.target.value);
                clearFieldError("supportTechnicianId");
              }}
              aria-invalid={Boolean(fieldErrors.supportTechnicianId)}
            >
              <option value="">Sin apoyo adicional</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="intervention-reinspection-reason"
            label="Motivo"
            required
            error={fieldErrors.reason}
            hint="Mínimo 8 caracteres (máximo 1000)."
          >
            <textarea
              id="intervention-reinspection-reason"
              className="textarea"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                clearFieldError("reason");
              }}
              placeholder="Describe el hallazgo que requiere una nueva inspección…"
              required
              aria-invalid={Boolean(fieldErrors.reason)}
              aria-describedby={
                fieldErrors.reason
                  ? "intervention-reinspection-reason-error"
                  : undefined
              }
            />
          </FormField>

          {errorMessage ? (
            <p className="errorText" role="alert">
              {errorMessage}
            </p>
          ) : null}
        </form>
      ) : null}
    </Modal>
  );
}
