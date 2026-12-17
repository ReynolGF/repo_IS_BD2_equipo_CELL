/**
 * Modal para capturar los parámetros de generación de un plan (línea autorizada, criticidad, total de tareas, cobertura y proporción por tipo) y enviarlos a `POST /plans/generate`.
 */

import { Loader2, Sparkles, WandSparkles } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { Note } from "#/shared/components/Note";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { CRITICALITY_LABELS, type Criticality } from "#/shared/types/domain";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { generatePlanSchema } from "../../application/schemas/plan.schemas";
import type { Plan } from "../../domain/entities/plan";
import { useGeneratePlan } from "../hooks/planHooks";
import styles from "../styles/planes.module.css";

interface GeneratePlanModalProps {
  open: boolean;
  onClose: () => void;
  onCreated?: (plan: Plan) => void;
}

const INITIAL_SHARES = { preventive: 50, corrective: 30, predictive: 20 };
const CRITICALITIES: Criticality[] = ["low", "medium", "high"];

type ShareKey = keyof typeof INITIAL_SHARES;

function roundedShareSum(shares: Record<ShareKey, number>): number {
  return (
    Math.round(shares.preventive) +
    Math.round(shares.corrective) +
    Math.round(shares.predictive)
  );
}

function defaultCoverage(equipmentCount: number | undefined): number {
  return Math.max(1, Math.min(5, equipmentCount || 1));
}

/**
 * Generación automática de plan.
 *
 * @param props - `open`, `onClose` y `onCreated(plan)` (navega al detalle).
 *
 * Filtra líneas por `user.generateLineIds ?? user.lineIds`; valida con `generatePlanSchema` (suma redondeada 99-101, cobertura ≤ total); por defecto 5 tareas, 50/30/20 y cobertura 1-5 según equipos de la línea. No expone `taskIds`, `originRevisionId` ni `strategy` aunque el contrato los soporte.
 */
export function GeneratePlanModal({
  open,
  onClose,
  onCreated,
}: GeneratePlanModalProps) {
  if (!open) return null;
  return <GeneratePlanContent onClose={onClose} onCreated={onCreated} />;
}

function GeneratePlanContent({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated?: (plan: Plan) => void;
}) {
  const { user } = useAuthorization();
  const linesQuery = useLines();
  const mutation = useGeneratePlan();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();

  // `null` significa "seguir la primera línea/cobertura disponible".
  const [lineId, setLineId] = useState<string | null>(null);
  const [totalTasks, setTotalTasks] = useState(5);
  const [shares, setShares] = useState(INITIAL_SHARES);
  const [coverage, setCoverage] = useState<number | null>(null);
  const [criticality, setCriticality] = useState<Criticality>("medium");

  // Alineado con el backend: solo se ofrecen líneas con autorización `can_generate`.
  const allowedLineIds = user?.generateLineIds ?? [];
  const lines = (linesQuery.data ?? []).filter(
    (line) => !user || allowedLineIds.includes(line.id),
  );
  const resolvedLineId = lineId ?? lines[0]?.id ?? "";
  const resolvedCoverage = coverage ?? defaultCoverage(lines[0]?.equipmentCount);
  const selectedLine = lines.find((line) => line.id === resolvedLineId);
  const totalShare = roundedShareSum(shares);
  const sumIsValid = totalShare >= 99 && totalShare <= 101;
  const shareError = fieldErrors.preventivePercentage;
  const errorMessage =
    formError ?? (mutation.error ? getErrorMessage(mutation.error) : null);

  const updateShare = (key: ShareKey, value: number) => {
    setShares((current) => ({ ...current, [key]: value }));
    clearFieldError("preventivePercentage");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const validation = validateForm(generatePlanSchema, {
      lineId: resolvedLineId,
      criticality,
      preventivePercentage: shares.preventive,
      correctivePercentage: shares.corrective,
      predictivePercentage: shares.predictive,
      systemCoverage: resolvedCoverage,
      totalTaskCount: totalTasks,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      const plan = await mutation.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Plan generado",
        description: `${plan.code} quedó en borrador con ${plan.tasks.length} tareas propuestas, pendiente de validación técnica.`,
      });
      onClose();
      onCreated?.(plan);
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  const shareFields: Array<{ key: ShareKey; label: string }> = [
    { key: "preventive", label: "Preventivo (%)" },
    { key: "corrective", label: "Correctivo (%)" },
    { key: "predictive", label: "Predictivo (%)" },
  ];

  return (
    <Modal
      open
      onClose={onClose}
      title="Generar plan automático"
      description="Define los criterios de generación. El plan se crea en estado borrador (generated) y queda pendiente de validación técnica."
      wide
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
            form="generate-plan-form"
            disabled={mutation.isPending || linesQuery.isPending}
            icon={
              mutation.isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <WandSparkles size={16} aria-hidden="true" />
              )
            }
          >
            {mutation.isPending ? "Generando…" : "Generar plan"}
          </Button>
        </>
      }
    >
      <form
        id="generate-plan-form"
        className={styles.modalForm}
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="formGrid">
          <FormField
            id="generate-line"
            label="Línea autorizada"
            required
            error={fieldErrors.lineId}
            hint="Sólo aparecen líneas autorizadas para tu perfil."
          >
            <select
              id="generate-line"
              className="select"
              value={resolvedLineId}
              onChange={(event) => {
                setLineId(event.target.value);
                clearFieldError("lineId");
              }}
              required
              aria-invalid={Boolean(fieldErrors.lineId)}
            >
              <option value="">Selecciona una línea</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} · {line.equipmentCount} equipos
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="generate-criticality"
            label="Criticidad del plan"
            required
            error={fieldErrors.criticality}
            hint="Nivel de criticidad con el que se genera el plan."
          >
            <select
              id="generate-criticality"
              className="select"
              value={criticality}
              onChange={(event) => {
                setCriticality(event.target.value as Criticality);
                clearFieldError("criticality");
              }}
              aria-invalid={Boolean(fieldErrors.criticality)}
            >
              {CRITICALITIES.map((option) => (
                <option key={option} value={option}>
                  {CRITICALITY_LABELS[option]}
                </option>
              ))}
            </select>
          </FormField>

          <FormField
            id="generate-total"
            label="Cantidad de tareas"
            required
            error={fieldErrors.totalTaskCount}
            hint="Entre 1 y 500 tareas. La disponibilidad puede limitar el total."
          >
            <input
              id="generate-total"
              className="input"
              type="number"
              min={1}
              max={500}
              step={1}
              value={totalTasks}
              onChange={(event) => {
                setTotalTasks(Number(event.target.value));
                clearFieldError("totalTaskCount");
                clearFieldError("systemCoverage");
              }}
              required
              aria-invalid={Boolean(fieldErrors.totalTaskCount)}
            />
          </FormField>

          <FormField
            id="generate-coverage"
            label="Sistemas/equipos a cubrir"
            required
            error={fieldErrors.systemCoverage}
            hint={
              <>
                Número de sistemas/equipos distintos que cubre el plan (1 a{" "}
                {Number.isFinite(totalTasks) ? totalTasks : 1}).
                {selectedLine
                  ? ` La línea tiene ${selectedLine.equipmentCount} equipos.`
                  : ""}
              </>
            }
          >
            <input
              id="generate-coverage"
              className="input"
              type="number"
              min={1}
              max={Math.max(1, Number.isFinite(totalTasks) ? totalTasks : 1)}
              step={1}
              value={resolvedCoverage}
              onChange={(event) => {
                setCoverage(Number(event.target.value));
                clearFieldError("systemCoverage");
              }}
              required
              aria-invalid={Boolean(fieldErrors.systemCoverage)}
            />
          </FormField>

          <div className="field">
            <span className="label">Resumen de parámetros</span>
            <div className={styles.parameterPreview}>
              <span>{totalTasks} tareas</span>
              <span>{resolvedCoverage} sistemas</span>
              <span>Criticidad {CRITICALITY_LABELS[criticality]}</span>
              <span>{totalShare}% asignado</span>
            </div>
          </div>

          <fieldset className={styles.sharesField}>
            <legend className="label">Proporción por tipo de tarea</legend>
            <div className={styles.sharesGrid}>
              {shareFields.map(({ key, label }) => (
                <div className="field" key={key}>
                  <label className="label" htmlFor={`share-${key}`}>
                    {label}
                  </label>
                  <input
                    id={`share-${key}`}
                    className="input"
                    type="number"
                    min={0}
                    max={100}
                    step={5}
                    value={shares[key]}
                    onChange={(event) =>
                      updateShare(key, Number(event.target.value))
                    }
                    aria-invalid={Boolean(fieldErrors.preventivePercentage)}
                  />
                </div>
              ))}
            </div>

            <div
              className={styles.shareBar}
              role="img"
              aria-label={`Distribución: ${shares.preventive}% preventivo, ${shares.corrective}% correctivo, ${shares.predictive}% predictivo`}
            >
              <span
                className={styles.sharePreventive}
                style={{
                  width: `${Math.min(100, Math.max(0, shares.preventive))}%`,
                }}
              />
              <span
                className={styles.shareCorrective}
                style={{
                  width: `${Math.min(100, Math.max(0, shares.corrective))}%`,
                }}
              />
              <span
                className={styles.sharePredictive}
                style={{
                  width: `${Math.min(100, Math.max(0, shares.predictive))}%`,
                }}
              />
            </div>
            <p
              className={sumIsValid && !shareError ? "hint" : "errorText"}
              aria-live="polite"
              role={sumIsValid && !shareError ? undefined : "alert"}
            >
              {shareError ??
                (sumIsValid
                  ? `La distribución suma ${totalShare}% y es válida.`
                  : `La distribución suma ${totalShare}%; debe estar entre 99% y 101%.`)}
            </p>
          </fieldset>
        </div>

        <Note>
          La selección concreta de tareas y la validación de equilibrio son
          responsabilidad del generador del backend. Esta pantalla sólo captura
          los parámetros y muestra el resultado que devuelve el servicio.
        </Note>

        {errorMessage ? (
          <p className="errorText" role="alert">
            <Sparkles size={14} aria-hidden="true" /> {errorMessage}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
