/**
 * Modal de alta/edición de técnico con datos de cuenta, especialidad, autorizaciones por línea
 * (con permisos independientes de generar y validar en cada línea) y cuenta activa.
 */

import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { useLines } from "#/features/lines/presentation/hooks/lineHooks";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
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

interface LinePermission {
  selected: boolean;
  canGenerate: boolean;
  canValidate: boolean;
}

function initialPermissions(
  technician: Technician | null,
): Record<string, LinePermission> {
  const result: Record<string, LinePermission> = {};
  if (!technician) return result;
  if (technician.authorizations.length > 0) {
    for (const authorization of technician.authorizations) {
      result[authorization.lineId] = {
        selected: true,
        canGenerate: authorization.canGenerate,
        canValidate: authorization.canValidate,
      };
    }
    return result;
  }
  // Compatibilidad con técnicos sin detalle de autorizaciones: se usa el resumen agregado.
  for (const lineId of technician.lineIds) {
    result[lineId] = {
      selected: true,
      canGenerate: technician.canGenerate,
      canValidate: technician.canValidate,
    };
  }
  return result;
}

/**
 * Formulario modal de técnico.
 *
 * @param props - `open`, `technician` (null para crear) y `onClose`.
 * Valida con `createTechnicianSchema`/`updateTechnicianSchema`. Las autorizaciones se envían
 * por línea (`authorizations`) tal como las espera el backend; cada línea autorizada debe
 * tener al menos un permiso (generar o validar).
 */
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
  const [permissions, setPermissions] = useState<Record<string, LinePermission>>(
    () => initialPermissions(technician),
  );
  const [isActive, setIsActive] = useState(technician?.isActive ?? true);

  const lines = linesQuery.data ?? [];
  const isEditing = Boolean(technician);
  const isPending = createTechnician.isPending || updateTechnician.isPending;

  const authorizationError =
    Object.entries(fieldErrors).find(
      ([key]) =>
        key === "authorizations" || key.startsWith("authorizations."),
    )?.[1] ??
    fieldErrors.canGenerate ??
    fieldErrors.canValidate;

  const clearAuthorizationErrors = () => {
    setFieldErrors((current) => {
      const keys = Object.keys(current).filter(
        (key) =>
          key === "authorizations" ||
          key.startsWith("authorizations.") ||
          key === "canGenerate" ||
          key === "canValidate",
      );
      if (keys.length === 0) return current;
      const next = { ...current };
      keys.forEach((key) => delete next[key]);
      return next;
    });
  };

  const toggleLine = (id: string) => {
    setPermissions((current) => {
      const existing = current[id];
      const next: LinePermission = existing?.selected
        ? { ...existing, selected: false }
        : {
            selected: true,
            canGenerate: existing?.canGenerate ?? true,
            canValidate: existing?.canValidate ?? true,
          };
      return { ...current, [id]: next };
    });
    clearAuthorizationErrors();
  };

  const setLinePermission = (
    id: string,
    key: "canGenerate" | "canValidate",
    value: boolean,
  ) => {
    setPermissions((current) => {
      const existing = current[id] ?? {
        selected: true,
        canGenerate: true,
        canValidate: true,
      };
      return { ...current, [id]: { ...existing, [key]: value } };
    });
    clearAuthorizationErrors();
  };

  const buildAuthorizations = () =>
    Object.entries(permissions)
      .filter(([, permission]) => permission.selected)
      .map(([lineId, permission]) => ({
        lineId,
        canGenerate: permission.canGenerate,
        canValidate: permission.canValidate,
      }));

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const authorizations = buildAuthorizations();

    if (technician) {
      const base = {
        id: technician.id,
        name,
        email,
        specialty,
        isActive,
        authorizations,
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
      authorizations,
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
          : "Registra un técnico y define en qué líneas y con qué permisos puede generar o validar planes."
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
            <label className="label">Líneas autorizadas y permisos</label>
            {lines.length === 0 ? (
              <span className="hint">
                {linesQuery.isPending
                  ? "Cargando líneas."
                  : "No hay líneas registradas."}
              </span>
            ) : (
              <div className="checkboxGrid">
                {lines.map((line) => {
                  const permission = permissions[line.id] ?? {
                    selected: false,
                    canGenerate: true,
                    canValidate: true,
                  };
                  return (
                    <div key={line.id} className="field">
                      <label className="checkboxRow">
                        <input
                          type="checkbox"
                          checked={permission.selected}
                          onChange={() => toggleLine(line.id)}
                          aria-label={`Autorizar ${line.name}`}
                        />
                        <span>
                          {line.name} <small>({line.process})</small>
                        </span>
                      </label>
                      {permission.selected ? (
                        <div className="checkboxRowGroup">
                          <label className="checkboxRow">
                            <input
                              type="checkbox"
                              checked={permission.canGenerate}
                              onChange={(event) =>
                                setLinePermission(
                                  line.id,
                                  "canGenerate",
                                  event.target.checked,
                                )
                              }
                            />
                            <span>Generar en {line.name}</span>
                          </label>
                          <label className="checkboxRow">
                            <input
                              type="checkbox"
                              checked={permission.canValidate}
                              onChange={(event) =>
                                setLinePermission(
                                  line.id,
                                  "canValidate",
                                  event.target.checked,
                                )
                              }
                            />
                            <span>Validar en {line.name}</span>
                          </label>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
            {authorizationError ? (
              <span className="errorText" role="alert">
                {authorizationError}
              </span>
            ) : (
              <span className="hint">
                Marca las líneas en las que el técnico puede trabajar y, en cada
                una, al menos un permiso (generar o validar). Sin líneas
                seleccionadas no tendrá autorizaciones.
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
