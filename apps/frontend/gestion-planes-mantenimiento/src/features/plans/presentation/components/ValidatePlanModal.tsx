/**
 * Modal para que un técnico con `can_validate` en la línea registre la validación de un plan en estado borrador.
 */

import { CheckCircle2, Loader2 } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Button } from "#/shared/components/Button";
import { PlanStatusBadge } from "#/shared/components/DomainBadge";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { validatePlanSchema } from "../../application/schemas/plan.schemas";
import type { Plan } from "../../domain/entities/plan";
import { canPlanAction } from "../../domain/state/planWorkflow";
import { useValidatePlan } from "../hooks/planHooks";
import styles from "../styles/planes.module.css";

interface ValidatePlanModalProps {
  open: boolean;
  plan: Plan | null;
  onClose: () => void;
}

/** Valida un plan en estado borrador (técnico con permiso de validación en la línea). */
export function ValidatePlanModal({
  open,
  plan,
  onClose,
}: ValidatePlanModalProps) {
  if (!open) return null;
  return <ValidatePlanContent plan={plan} onClose={onClose} />;
}

function ValidatePlanContent({
  plan,
  onClose,
}: {
  plan: Plan | null;
  onClose: () => void;
}) {
  const mutation = useValidatePlan();
  const { user, hasPermission } = useAuthorization();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [observations, setObservations] = useState("");

  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plan) return;
    setFormError(null);
    if (!canPlanAction("validate", plan, { user, hasPermission })) {
      setFormError(
        "El plan ya no está en estado borrador o no tienes autorización para validarlo en esta línea.",
      );
      return;
    }
    const validation = validateForm(validatePlanSchema, {
      planId: plan.id,
      observations,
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
        title: "Plan validado",
        description: `${plan.code} quedó pendiente de revisión por el jefe de planta.`,
      });
      onClose();
    } catch (caught) {
      setFormError(getErrorMessage(caught));
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!mutation.isPending) onClose();
      }}
      title="Validar plan"
      description="La validación registra al técnico y pasa el plan a revisión del jefe de planta."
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
            form="validate-plan-form"
            variant="success"
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <CheckCircle2 size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending ? "Validando…" : "Registrar validación"}
          </Button>
        </>
      }
    >
      {plan ? (
        <form
          id="validate-plan-form"
          className="formStack"
          onSubmit={handleSubmit}
          noValidate
        >
          <div className={styles.reviewSummary}>
            <div>
              <span className={styles.reviewCode}>{plan.code}</span>
              <h3>{plan.lineName}</h3>
              <p>
                {plan.tasks.length} tareas ·{" "}
                {plan.parameters.systemCoverage}% cobertura
              </p>
            </div>
            <PlanStatusBadge status={plan.status} />
          </div>

          <FormField
            id="validate-plan-observations"
            label="Observaciones"
            error={fieldErrors.observations}
            hint="Opcional, máximo 1000 caracteres. Se guardan con fecha y técnico validador."
          >
            <textarea
              id="validate-plan-observations"
              className="textarea"
              value={observations}
              onChange={(event) => {
                setObservations(event.target.value);
                clearFieldError("observations");
              }}
              placeholder="Observaciones opcionales para el expediente del plan…"
              aria-invalid={Boolean(fieldErrors.observations)}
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
