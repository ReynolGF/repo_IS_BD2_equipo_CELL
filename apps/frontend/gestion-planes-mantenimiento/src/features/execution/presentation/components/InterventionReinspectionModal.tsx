import { Loader2, RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/ToastStore";
import { Button } from "#/shared/components/Button";
import { Modal } from "#/shared/components/Modal";
import { formatDateTime } from "#/shared/utils/formatDateTime";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import type { ExecutionIntervention } from "../../domain/entities/executionPlan";
import { useRequestInterventionReinspection } from "../hooks/useRequestInterventionReinspection";
import { useSupportTechnicians } from "../hooks/useSupportTechnicians";
import styles from "../styles/execution.module.css";

interface InterventionReinspectionModalProps {
  open: boolean;
  planId: string;
  intervention: ExecutionIntervention | null;
  onClose: () => void;
}

export function InterventionReinspectionModal({
  open,
  planId,
  intervention,
  onClose,
}: InterventionReinspectionModalProps) {
  const mutation = useRequestInterventionReinspection();
  const techniciansQuery = useSupportTechnicians(open ? planId : undefined);
  const pushToast = useToastStore((state) => state.push);
  const [supportTechnicianId, setSupportTechnicianId] = useState("");
  const [reason, setReason] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setSupportTechnicianId("");
    setReason("");
    setError(null);
    mutation.reset();
  }, [open, intervention?.id]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!intervention) return;
    setError(null);
    try {
      await mutation.mutateAsync({
        interventionId: intervention.id,
        reason,
        ...(supportTechnicianId ? { supportTechnicianId } : {}),
      });
      pushToast({
        tone: "success",
        title: "Reinspección solicitada",
        description: `La solicitud quedó vinculada a la intervención de ${intervention.taskTitle}.`,
      });
      onClose();
    } catch (caught) {
      setError(getErrorMessage(caught));
    }
  };

  const errorMessage =
    error ?? (mutation.error ? getErrorMessage(mutation.error) : null);
  const technicians = techniciansQuery.data ?? [];

  return (
    <Modal
      open={open}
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
        >
          <div className={styles.modalPlan}>
            <span>{intervention.planCode}</span>
            <strong>{intervention.taskTitle}</strong>
            <small>
              {intervention.operatorName} ·{" "}
              {formatDateTime(intervention.createdAt)}
            </small>
          </div>

          <div className="field">
            <label
              className="label"
              htmlFor="intervention-reinspection-support"
            >
              Técnico de apoyo (opcional)
            </label>
            <select
              id="intervention-reinspection-support"
              className="select"
              value={supportTechnicianId}
              onChange={(event) => setSupportTechnicianId(event.target.value)}
            >
              <option value="">Sin apoyo adicional</option>
              {technicians.map((technician) => (
                <option key={technician.id} value={technician.id}>
                  {technician.name}
                </option>
              ))}
            </select>
            <span className="hint">
              Se muestran los técnicos creadores o validadores del plan.
            </span>
          </div>

          <div className="field">
            <label className="label" htmlFor="intervention-reinspection-reason">
              Motivo <span className="required">*</span>
            </label>
            <textarea
              id="intervention-reinspection-reason"
              className="textarea"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              placeholder="Describe el hallazgo que requiere una nueva inspección…"
              required
            />
            <span className="hint">Mínimo 8 caracteres.</span>
          </div>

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
