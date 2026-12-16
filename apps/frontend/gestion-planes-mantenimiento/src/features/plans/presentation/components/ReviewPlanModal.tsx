/**
 * Modal para que el jefe apruebe el plan o pida un plan nuevo con criterios obligatorios; valida con `reviewPlanSchema` y comprueba la transición con `canPlanAction`.
 */

import { CheckCircle2, Loader2, RotateCcw, XCircle } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { reviewPlanSchema } from "../../application/schemas/plan.schemas";
import type { Plan } from "../../domain/entities/plan";
import { canPlanAction } from "../../domain/state/planWorkflow";
import { useReviewPlan } from "../hooks/planHooks";
import styles from "../styles/planes.module.css";
import { PlanStatusBadge } from "#/shared/components/DomainBadge";

interface ReviewPlanModalProps {
  open: boolean;
  plan: Plan | null;
  onClose: () => void;
}

type Decision = "aprobar" | "rechazar";

/**
 * Revisión de plan (aprobar / pedir ajustes).
 *
 * @param props - `open`, `plan` y `onClose`.
 * Usa `useReviewPlan`; al rechazar exige `newGenerationCriteria` (máximo 2000) y al aprobar lo excluye.
 */
export function ReviewPlanModal({ open, plan, onClose }: ReviewPlanModalProps) {
  if (!open) return null;
  return <ReviewPlanContent plan={plan} onClose={onClose} />;
}

function ReviewPlanContent({
  plan,
  onClose,
}: {
  plan: Plan | null;
  onClose: () => void;
}) {
  const mutation = useReviewPlan();
  const { user, hasPermission } = useAuthorization();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [decision, setDecision] = useState<Decision>("aprobar");
  const [observations, setObservations] = useState("");
  const [criteria, setCriteria] = useState("");

  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plan) return;
    setFormError(null);
    const action = decision === "aprobar" ? "approve" : "reject";
    if (!canPlanAction(action, plan, { user, hasPermission })) {
      setFormError("El plan ya no está pendiente de revisión.");
      return;
    }
    const payload =
      decision === "rechazar"
        ? {
            planId: plan.id,
            decision,
            observations,
            newGenerationCriteria: criteria,
          }
        : { planId: plan.id, decision, observations };
    const validation = validateForm(reviewPlanSchema, payload);
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await mutation.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title:
          decision === "aprobar" ? "Plan aprobado" : "Ajustes solicitados",
        description:
          decision === "aprobar"
            ? `${plan.code} quedó listo para asignación.`
            : `${plan.code} volvió al técnico con tus observaciones.`,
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
      title="Revisar plan"
      description="Decide si el plan puede continuar o si requiere una nueva propuesta."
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
            form="review-plan-form"
            variant={decision === "aprobar" ? "success" : "danger"}
            disabled={mutation.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : decision === "aprobar" ? (
                <CheckCircle2 size={16} aria-hidden="true" />
              ) : (
                <RotateCcw size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending
              ? "Guardando…"
              : decision === "aprobar"
                ? "Aprobar plan"
                : "Pedir nuevo plan"}
          </Button>
        </>
      }
    >
      {plan ? (
        <form
          id="review-plan-form"
          className={styles.modalForm}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className={styles.reviewSummary}>
            <div>
              <span className={styles.reviewCode}>{plan.code}</span>
              <h3>{plan.lineName}</h3>
              <p>
                {plan.tasks.length} tareas · {plan.parameters.systemCoverage}%
                cobertura · {plan.createdByName}
              </p>
            </div>
            <PlanStatusBadge status={plan.status} />
          </div>

          <fieldset className={styles.decisionGroup}>
            <legend className="label">Decisión</legend>
            <div className={styles.decisionOptions}>
              <button
                type="button"
                className={[
                  styles.decisionOption,
                  decision === "aprobar" ? styles.decisionApprove : undefined,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => {
                  setDecision("aprobar");
                  clearFieldError("newGenerationCriteria");
                }}
                aria-pressed={decision === "aprobar"}
              >
                <CheckCircle2 size={17} aria-hidden="true" />
                <span>
                  <strong>Aprobar</strong>
                  <small>El plan puede asignarse y ejecutarse.</small>
                </span>
              </button>
              <button
                type="button"
                className={[
                  styles.decisionOption,
                  decision === "rechazar" ? styles.decisionReject : undefined,
                ]
                  .filter(Boolean)
                  .join(" ")}
                onClick={() => setDecision("rechazar")}
                aria-pressed={decision === "rechazar"}
              >
                <XCircle size={17} aria-hidden="true" />
                <span>
                  <strong>Pedir ajustes</strong>
                  <small>El técnico recibirá tus observaciones.</small>
                </span>
              </button>
            </div>
          </fieldset>

          <FormField
            id="review-observations"
            label="Observaciones"
            error={fieldErrors.observations}
            hint="Se guardan con fecha y revisor (máximo 1000 caracteres)."
          >
            <textarea
              id="review-observations"
              className="textarea"
              value={observations}
              onChange={(event) => {
                setObservations(event.target.value);
                clearFieldError("observations");
              }}
              placeholder={
                decision === "aprobar"
                  ? "Observaciones opcionales para el expediente del plan…"
                  : "Observaciones opcionales sobre los ajustes solicitados…"
              }
              aria-invalid={Boolean(fieldErrors.observations)}
            />
          </FormField>

          {decision === "rechazar" ? (
            <FormField
              id="review-criteria"
              label="Criterios para el nuevo plan"
              required
              error={fieldErrors.newGenerationCriteria}
              hint="El backend exige estos criterios para generar la nueva propuesta (máximo 2000 caracteres)."
            >
              <textarea
                id="review-criteria"
                className="textarea"
                value={criteria}
                onChange={(event) => {
                  setCriteria(event.target.value);
                  clearFieldError("newGenerationCriteria");
                }}
                placeholder="Explica qué cobertura, proporción o criterio debe cumplir el nuevo plan…"
                required
                aria-invalid={Boolean(fieldErrors.newGenerationCriteria)}
              />
            </FormField>
          ) : null}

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
