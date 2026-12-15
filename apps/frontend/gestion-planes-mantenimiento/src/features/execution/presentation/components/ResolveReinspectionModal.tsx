import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/ToastStore";
import { Button } from "#/shared/components/Button";
import { Modal } from "#/shared/components/Modal";
import { Note } from "#/shared/components/Note";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { MANUAL_RESULT_LABELS } from "../../application/dto/ExecutionDto";
import type {
  CompatManualResult,
  ExecutionPlan,
  ExecutionReinspection,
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

export function ResolveReinspectionModal({
  open,
  plan,
  reinspection,
  onClose,
}: ResolveReinspectionModalProps) {
  const mutation = useResolveReinspection();
  const pushToast = useToastStore((state) => state.push);
  const [manualResult, setManualResult] =
    useState<CompatManualResult>("confirmed");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setManualResult("confirmed");
    setError(null);
    mutation.reset();
  }, [open, reinspection?.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!reinspection) return;
    setError(null);
    try {
      await mutation.mutateAsync({
        reinspectionId: reinspection.id,
        manualResult,
      });
      pushToast({
        tone: "success",
        title: "Reinspección resuelta",
        description: `Se registró «${MANUAL_RESULT_LABELS[manualResult]}» en la solicitud de ${reinspection.planCode ?? plan?.code ?? "plan"}.`,
      });
      onClose();
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  };

  const errorMessage =
    error ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  return (
    <Modal
      open={open}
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

          <div className="field">
            <label className="label" htmlFor="reinspection-manual-result">
              Resultado manual <span className="required">*</span>
            </label>
            <select
              id="reinspection-manual-result"
              className="select"
              value={manualResult}
              onChange={(event) =>
                setManualResult(event.target.value as CompatManualResult)
              }
            >
              {MANUAL_RESULTS.map((value) => (
                <option key={value} value={value}>
                  {MANUAL_RESULT_LABELS[value]}
                </option>
              ))}
            </select>
          </div>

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
