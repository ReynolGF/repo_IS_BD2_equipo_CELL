/**
 * Modal de alta/edición de operario con datos de cuenta, edad, turno, líneas asignadas y cuenta activa.
 */

import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { LineCheckboxGrid } from "#/shared/components/LineCheckboxGrid";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import {
  createOperatorSchema,
  updateOperatorSchema,
} from "../../application/schemas/operator.schemas";
import type { Operator } from "../../domain/models/Operator";
import { useCreateOperator, useUpdateOperator } from "../hooks/operatorHooks";

interface OperatorFormModalProps {
  open: boolean;
  operator: Operator | null;
  onClose: () => void;
}

const SHIFT_OPTIONS = [
  { value: "morning", label: "Mañana" },
  { value: "afternoon", label: "Tarde" },
  { value: "night", label: "Noche" },
] as const;

type ShiftValue = (typeof SHIFT_OPTIONS)[number]["value"];

function isShiftValue(value: string): value is ShiftValue {
  return SHIFT_OPTIONS.some((option) => option.value === value);
}

/**
 * Formulario modal de operario.
 *
 * @param props - `open`, `operator` (null para crear) y `onClose`.
 * Valida con `createOperatorSchema`/`updateOperatorSchema`; en edición deja la contraseña vacía para no cambiarla y sincroniza `lineIds` e `isActive`.
 */
export function OperatorFormModal({
  open,
  operator,
  onClose,
}: OperatorFormModalProps) {
  if (!open) return null;
  return <OperatorFormContent operator={operator} onClose={onClose} />;
}

function OperatorFormContent({
  operator,
  onClose,
}: {
  operator: Operator | null;
  onClose: () => void;
}) {
  const linesQuery = useLines();
  const createOperator = useCreateOperator();
  const updateOperator = useUpdateOperator();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();

  const [name, setName] = useState(operator?.name ?? "");
  const [email, setEmail] = useState(operator?.email ?? "");
  const [password, setPassword] = useState("");
  const [age, setAge] = useState<number>(operator?.age ?? 30);
  const [shift, setShift] = useState<ShiftValue>(
    operator && isShiftValue(operator.shiftId) ? operator.shiftId : "morning",
  );
  const [lineIds, setLineIds] = useState<string[]>(operator?.lineIds ?? []);
  const [isActive, setIsActive] = useState(operator?.isActive ?? true);

  const lines = linesQuery.data ?? [];
  const isEditing = Boolean(operator);
  const isPending = createOperator.isPending || updateOperator.isPending;

  const toggleLine = (id: string) => {
    setLineIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (operator) {
      const base = {
        id: operator.id,
        name,
        email,
        age,
        shift,
        isActive,
        lineIds,
      };
      const payload = password.trim() ? { ...base, password } : base;
      const validation = validateForm(updateOperatorSchema, payload);
      if (!validation.success) {
        setFieldErrors(validation.errors);
        return;
      }
      setFieldErrors({});
      try {
        await updateOperator.mutateAsync(validation.data);
        pushToast({
          tone: "success",
          title: "Operario actualizado",
          description: `${validation.data.name} se actualizó correctamente.`,
        });
        onClose();
      } catch (error) {
        setFormError(getErrorMessage(error));
      }
      return;
    }

    const validation = validateForm(createOperatorSchema, {
      name,
      email,
      password,
      age,
      shift,
      lineIds,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await createOperator.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Operario creado",
        description: `${validation.data.name} quedó registrado.`,
      });
      onClose();
    } catch (error) {
      setFormError(getErrorMessage(error));
    }
  };

  return (
    <Modal
      open
      onClose={() => {
        if (!isPending) onClose();
      }}
      title={isEditing ? "Editar operario" : "Nuevo operario"}
      description={
        isEditing
          ? "Actualiza los datos del operario, su turno, líneas y estado de la cuenta."
          : "Registra un operario con su turno y asígnalo a una o varias líneas."
      }
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="operator-form"
            disabled={isPending}
            icon={
              isPending ? (
                <Loader2 size={16} className="spin" aria-hidden="true" />
              ) : (
                <Save size={16} aria-hidden="true" />
              )
            }
          >
            {isPending
              ? "Guardando."
              : isEditing
                ? "Guardar cambios"
                : "Crear operario"}
          </Button>
        </>
      }
    >
      <form id="operator-form" className="formStack" onSubmit={handleSubmit} noValidate>
        <div className="formGrid">
          <FormField
            id="operator-name"
            label="Nombre completo"
            required
            error={fieldErrors.name}
          >
            <input
              id="operator-name"
              className="input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError("name");
              }}
              maxLength={150}
              required
              aria-invalid={Boolean(fieldErrors.name)}
            />
          </FormField>

          <FormField
            id="operator-email"
            label="Correo electrónico"
            required
            error={fieldErrors.email}
          >
            <input
              id="operator-email"
              className="input"
              type="email"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                clearFieldError("email");
              }}
              required
              aria-invalid={Boolean(fieldErrors.email)}
            />
          </FormField>

          <FormField
            id="operator-password"
            label="Contraseña"
            required={!isEditing}
            error={fieldErrors.password}
            hint="Entre 8 y 128 caracteres."
          >
            <input
              id="operator-password"
              className="input"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                clearFieldError("password");
              }}
              placeholder={
                isEditing
                  ? "Dejar vacío para mantener la actual"
                  : "Mínimo 8 caracteres"
              }
              required={!isEditing}
              aria-invalid={Boolean(fieldErrors.password)}
            />
          </FormField>

          <FormField
            id="operator-age"
            label="Edad"
            required
            error={fieldErrors.age}
            hint="Entre 1 y 120 años."
          >
            <input
              id="operator-age"
              className="input"
              type="number"
              min={1}
              max={120}
              step={1}
              value={Number.isFinite(age) ? age : ""}
              onChange={(event) => {
                setAge(
                  event.target.value === ""
                    ? Number.NaN
                    : Number(event.target.value),
                );
                clearFieldError("age");
              }}
              required
              aria-invalid={Boolean(fieldErrors.age)}
            />
          </FormField>

          <FormField
            id="operator-shift"
            label="Turno"
            required
            error={fieldErrors.shift}
          >
            <select
              id="operator-shift"
              className="select"
              value={shift}
              onChange={(event) => {
                setShift(event.target.value as ShiftValue);
                clearFieldError("shift");
              }}
              aria-invalid={Boolean(fieldErrors.shift)}
            >
              {SHIFT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </FormField>

          <div className="field formGridFull">
            <label className="label">Líneas asignadas</label>
            <LineCheckboxGrid
              lines={lines}
              selectedIds={lineIds}
              onToggle={toggleLine}
              loading={linesQuery.isPending}
            />
            <span className="hint">
              El operario solo puede ser asignado a planes de las líneas donde
              está asignado.
            </span>
          </div>

          {isEditing ? (
            <div className="field formGridFull">
              <label className="checkboxRow">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(event) => setIsActive(event.target.checked)}
                />
                <span>Cuenta activa (puede iniciar sesión)</span>
              </label>
              <span className="hint">
                Al desactivar la cuenta se liberan sus asignaciones a planes no
                finalizados y a líneas; el historial se conserva.
              </span>
            </div>
          ) : null}
        </div>

        {formError ? (
          <p className="errorText" role="alert">
            {formError}
          </p>
        ) : null}
      </form>
    </Modal>
  );
}
