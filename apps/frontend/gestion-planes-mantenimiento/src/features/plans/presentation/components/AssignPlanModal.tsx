/**
 * Modal para asignar un plan aprobado a uno o varios operarios compatibles con su línea; usa `useAssignPlan` y la fecha actual del navegador.
 */

import { Loader2, UserCheck } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useOperators } from "#/features/operators/presentation/hooks/operatorHooks";
import { Avatar } from "#/shared/components/Avatar";
import { Button } from "#/shared/components/Button";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { localDateString } from "#/shared/utils/formatLocalDate";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { assignPlanFormSchema } from "../../application/schemas/plan.schemas";
import type { Plan } from "../../domain/entities/plan";
import { canPlanAction } from "../../domain/state/planWorkflow";
import { useAssignPlan } from "../hooks/planHooks";
import styles from "../styles/planes.module.css";

interface AssignPlanModalProps {
  open: boolean;
  plan: Plan | null;
  onClose: () => void;
}

/**
 * Asignación de plan a operarios.
 *
 * @param props - `open`, `plan` y `onClose`.
 *
 * Comportamiento: filtra operarios activos por `lineIds.includes(plan.lineId)`, muestra como no disponibles los de otras líneas, valida con `assignPlanFormSchema`, comprueba `canPlanAction("assign", plan, ...)` (permitido en `aprobado`, `asignado` y `en-ejecucion`) y envía una mutación por operario con `assignmentDate` = fecha local actual (`localDateString()`). El backend solo registra la asignación del plan a cada operario (no reparte tareas individuales).
 */
export function AssignPlanModal({ open, plan, onClose }: AssignPlanModalProps) {
  if (!open) return null;
  return <AssignPlanContent plan={plan} onClose={onClose} />;
}

function AssignPlanContent({
  plan,
  onClose,
}: {
  plan: Plan | null;
  onClose: () => void;
}) {
  const mutation = useAssignPlan();
  const operatorsQuery = useOperators();
  const { user, hasPermission } = useAuthorization();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [selected, setSelected] = useState<string[]>([]);

  // El backend solo admite operarios activos y asignados a la línea del plan.
  const operators = (operatorsQuery.data ?? []).filter(
    (operator) => operator.isActive,
  );
  const compatible = operators.filter((operator) =>
    plan ? operator.lineIds.includes(plan.lineId) : false,
  );
  const incompatible = operators.filter(
    (operator) => plan && !operator.lineIds.includes(plan.lineId),
  );
  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  const toggle = (operatorId: string) => {
    setSelected((current) =>
      current.includes(operatorId)
        ? current.filter((id) => id !== operatorId)
        : [...current, operatorId],
    );
    clearFieldError("operatorIds");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!plan) return;
    setFormError(null);
    if (!canPlanAction("assign", plan, { user, hasPermission })) {
      setFormError(
        "El plan ya no está aprobado o en ejecución para asignación.",
      );
      return;
    }
    const validation = validateForm(assignPlanFormSchema, {
      planId: plan.id,
      operatorIds: selected,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      const assignmentDate = localDateString();
      for (const operatorId of validation.data.operatorIds) {
        await mutation.mutateAsync({
          planId: validation.data.planId,
          operatorId,
          assignmentDate,
        });
      }
      pushToast({
        tone: "success",
        title: "Plan asignado",
        description: `${plan.code} se distribuyó entre ${selected.length} operario(s).`,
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
      title="Asignar plan a operarios"
      description="Selecciona los operarios activos de la línea del plan. El backend registra la asignación del plan a cada operario (no reparte tareas individuales) con la fecha local de hoy."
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
            form="assign-plan-form"
            disabled={mutation.isPending || selected.length === 0}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <UserCheck size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending
              ? "Asignando…"
              : `Asignar a ${selected.length || "—"}`}
          </Button>
        </>
      }
    >
      {plan ? (
        <form
          id="assign-plan-form"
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
                cobertura
              </p>
            </div>
            <span className={styles.assignmentBadge}>
              {user?.name ?? "Administrador"} asigna
            </span>
          </div>

          <div className={styles.operatorPicker}>
            <p className="label">
              Operarios compatibles con la línea {plan.lineName}
            </p>
            {compatible.length === 0 ? (
              <p className="hint">No hay operarios asignados a esta línea.</p>
            ) : (
              compatible.map((operator) => (
                <label key={operator.id} className={styles.operatorOption}>
                  <input
                    type="checkbox"
                    checked={selected.includes(operator.id)}
                    onChange={() => toggle(operator.id)}
                  />
                  <Avatar name={operator.name} soft size={32} />
                  <span className={styles.operatorInfo}>
                    <strong>{operator.name}</strong>
                    <small>
                      {operator.shiftName} · cumplimiento {operator.compliance}%
                      · {operator.assignedPlans}{" "}
                      {operator.assignedPlans === 1
                        ? "plan activo"
                        : "planes activos"}
                    </small>
                  </span>
                </label>
              ))
            )}
            {fieldErrors.operatorIds ? (
              <p className="errorText" role="alert">
                {fieldErrors.operatorIds}
              </p>
            ) : null}
          </div>

          {incompatible.length > 0 ? (
            <details className={styles.incompatibleGroup}>
              <summary>
                {incompatible.length} operarios de otras líneas no disponibles
              </summary>
              <ul>
                {incompatible.map((operator) => (
                  <li key={operator.id}>
                    {operator.name} · {operator.lineNames.join(", ")}
                  </li>
                ))}
              </ul>
            </details>
          ) : null}

          <p className="hint">
            Solo se muestran operarios activos. El backend rechaza asignar un
            operario de otra línea o que ya tenga otro plan en la misma fecha.
          </p>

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
