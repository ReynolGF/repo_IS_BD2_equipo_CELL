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
  createTechnicianSchema,
  updateTechnicianSchema,
} from "../../application/schemas/technician.schemas";
import type { Technician } from "../../domain/models/Technician";
import { useCreateTechnician, useUpdateTechnician } from "../hooks/technicianHooks";

interface TechnicianFormModalProps {
  open: boolean;
  technician: Technician | null;
  onClose: () => void;
}

export function TechnicianFormModal({
  open,
  technician,
  onClose,
}: TechnicianFormModalProps) {
  if (!open) return null;
  return <TechnicianFormContent technician={technician} onClose={onClose} />;
}

function TechnicianFormContent({
  technician,
  onClose,
}: {
  technician: Technician | null;
  onClose: () => void;
}) {
  const linesQuery = useLines();
  const createTechnician = useCreateTechnician();
  const updateTechnician = useUpdateTechnician();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();

  const [name, setName] = useState(technician?.name ?? "");
  const [email, setEmail] = useState(technician?.email ?? "");
  const [specialty, setSpecialty] = useState(technician?.specialty ?? "");
  const [password, setPassword] = useState("");
  const [lineIds, setLineIds] = useState<string[]>(technician?.lineIds ?? []);
  const [canGenerate, setCanGenerate] = useState(technician?.canGenerate ?? true);
  const [canValidate, setCanValidate] = useState(technician?.canValidate ?? true);
  const [isActive, setIsActive] = useState(technician?.isActive ?? true);

  const lines = linesQuery.data ?? [];
  const isEditing = Boolean(technician);
  const isPending = createTechnician.isPending || updateTechnician.isPending;

  const toggleLine = (id: string) => {
    setLineIds((current) =>
      current.includes(id)
        ? current.filter((item) => item !== id)
        : [...current, id],
    );
    clearFieldError("canGenerate");
    clearFieldError("canValidate");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (technician) {
      const base = {
        id: technician.id,
        name,
        email,
        specialty,
        isActive,
        lineIds,
        canGenerate,
        canValidate,
      };
      const payload = password.trim() ? { ...base, password } : base;
      const validation = validateForm(updateTechnicianSchema, payload);
      if (!validation.success) {
        setFieldErrors(validation.errors);
        return;
      }
      setFieldErrors({});
      try {
        await updateTechnician.mutateAsync(validation.data);
        pushToast({
          tone: "success",
          title: "Técnico actualizado",
          description: `${validation.data.name} se actualizó correctamente.`,
        });
        onClose();
      } catch (error) {
        setFormError(getErrorMessage(error));
      }
      return;
    }

    const validation = validateForm(createTechnicianSchema, {
      name,
      email,
      specialty,
      password,
      lineIds,
      canGenerate,
      canValidate,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await createTechnician.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Técnico creado",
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
      title={isEditing ? "Editar técnico" : "Nuevo técnico"}
      description={
        isEditing
          ? "Actualiza los datos, el estado de la cuenta y sus autorizaciones por línea."
          : "Registra un técnico y define en qué líneas puede generar o validar planes."
      }
      wide
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="technician-form"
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
              ? "Guardando…"
              : isEditing
                ? "Guardar cambios"
                : "Crear técnico"}
          </Button>
        </>
      }
    >
      <form
        id="technician-form"
        className="formStack"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="formGrid">
          <FormField
            id="technician-name"
            label="Nombre completo"
            required
            error={fieldErrors.name}
          >
            <input
              id="technician-name"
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
            id="technician-email"
            label="Correo electrónico"
            required
            error={fieldErrors.email}
          >
            <input
              id="technician-email"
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
            id="technician-specialty"
            label="Especialidad"
            required
            error={fieldErrors.specialty}
          >
            <input
              id="technician-specialty"
              className="input"
              value={specialty}
              onChange={(event) => {
                setSpecialty(event.target.value);
                clearFieldError("specialty");
              }}
              placeholder="Ej. Mecánica industrial"
              maxLength={150}
              required
              aria-invalid={Boolean(fieldErrors.specialty)}
            />
          </FormField>

          <FormField
            id="technician-password"
            label="Contraseña"
            required={!isEditing}
            error={fieldErrors.password}
            hint="Entre 8 y 128 caracteres."
          >
            <input
              id="technician-password"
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

          <div className="field formGridFull">
            <label className="label">Líneas autorizadas</label>
            <LineCheckboxGrid
              lines={lines}
              selectedIds={lineIds}
              onToggle={toggleLine}
              loading={linesQuery.isPending}
            />
            <span className="hint">
              Marca las líneas en las que el técnico puede trabajar. Sin líneas
              seleccionadas no tendrá autorizaciones.
            </span>
          </div>

          <div className="field formGridFull">
            <label className="label">Permisos en las líneas autorizadas</label>
            <div className="checkboxRowGroup">
              <label className="checkboxRow">
                <input
                  type="checkbox"
                  checked={canGenerate}
                  onChange={(event) => {
                    setCanGenerate(event.target.checked);
                    clearFieldError("canGenerate");
                  }}
                />
                <span>Puede generar planes</span>
              </label>
              <label className="checkboxRow">
                <input
                  type="checkbox"
                  checked={canValidate}
                  onChange={(event) => {
                    setCanValidate(event.target.checked);
                    clearFieldError("canValidate");
                  }}
                />
                <span>Puede validar planes</span>
              </label>
            </div>
            {fieldErrors.canGenerate ? (
              <span className="errorText" role="alert">
                {fieldErrors.canGenerate}
              </span>
            ) : (
              <span className="hint">
                Si se seleccionan líneas, debe concederse al menos un permiso
                (generar o validar).
              </span>
            )}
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
                Desactivar la cuenta equivale a darla de baja: el historial se
                conserva y la persona no podrá iniciar sesión.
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
