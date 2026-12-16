/**
 * Modal de alta/edición de equipo con nombre, descripción y selección de línea; valida con `systemFormSchema`.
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
import { systemFormSchema } from "../../application/schemas/system.schemas";
import type { System } from "../../domain/models/System";
import { useCreateSystem, useUpdateSystem } from "../hooks/systemHooks";

interface SystemFormModalProps {
  open: boolean;
  system: System | null;
  onClose: () => void;
}

/**
 * Formulario modal de equipo.
 *
 * @param props - `open`, `system` (null para crear) y `onClose`.
 * Al crear preselecciona la primera línea disponible si no hay líneas; al editar advierte que el equipo quedará asociado solo a la línea elegida.
 */
export function SystemFormModal({ open, system, onClose }: SystemFormModalProps) {
  if (!open) return null;
  return <SystemFormContent system={system} onClose={onClose} />;
}

function SystemFormContent({
  system,
  onClose,
}: {
  system: System | null;
  onClose: () => void;
}) {
  const linesQuery = useLines();
  const createSystem = useCreateSystem();
  const updateSystem = useUpdateSystem();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [name, setName] = useState(system?.name ?? "");
  const [description, setDescription] = useState(system?.description ?? "");
  // `null` significa "seguir la primera línea disponible" al crear.
  const [lineId, setLineId] = useState<string | null>(
    system ? system.lineId : null,
  );

  const lines = linesQuery.data ?? [];
  const resolvedLineId = lineId ?? lines[0]?.id ?? "";
  const isEditing = Boolean(system);
  const isPending = createSystem.isPending || updateSystem.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const validation = validateForm(systemFormSchema, {
      name,
      description,
      lineId: resolvedLineId,
    });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    const data = validation.data;

    try {
      if (system) {
        await updateSystem.mutateAsync({
          id: system.id,
          name: data.name,
          description: data.description,
          lineId: data.lineId,
        });
        pushToast({
          tone: "success",
          title: "Sistema actualizado",
          description: `${data.name} se actualizó correctamente.`,
        });
      } else {
        await createSystem.mutateAsync({
          name: data.name,
          description: data.description,
          ...(data.lineId ? { lineId: data.lineId } : {}),
        });
        pushToast({
          tone: "success",
          title: "Sistema creado",
          description: data.lineId
            ? `${data.name} quedó registrado en la línea seleccionada.`
            : `${data.name} quedó registrado sin línea asignada.`,
        });
      }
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
      title={isEditing ? "Editar sistema o equipo" : "Nuevo sistema o equipo"}
      description={
        isEditing
          ? "Modifica el nombre, la descripción o la línea del equipo."
          : "Registra un equipo y asígnalo a una línea de producción."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="system-form"
            disabled={isPending || linesQuery.isPending}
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
                : "Crear sistema"}
          </Button>
        </>
      }
    >
      <form id="system-form" className="formStack" onSubmit={handleSubmit} noValidate>
        <div className="formGrid">
          <FormField
            id="system-name"
            label="Nombre"
            required
            wide
            error={fieldErrors.name}
            hint="Entre 1 y 150 caracteres."
          >
            <input
              id="system-name"
              className="input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError("name");
              }}
              placeholder="Ej. Bomba centrífuga"
              maxLength={150}
              required
              aria-invalid={Boolean(fieldErrors.name)}
            />
          </FormField>

          <FormField
            id="system-description"
            label="Descripción"
            wide
            error={fieldErrors.description}
            hint={`Opcional, máximo 500 caracteres (${description.trim().length}/500).`}
          >
            <textarea
              id="system-description"
              className="textarea"
              value={description}
              onChange={(event) => {
                setDescription(event.target.value);
                clearFieldError("description");
              }}
              placeholder="Describe la función del equipo dentro del proceso…"
              maxLength={500}
              aria-invalid={Boolean(fieldErrors.description)}
            />
          </FormField>

          <FormField
            id="system-line"
            label="Línea de producción"
            wide
            error={fieldErrors.lineId}
            hint={
              isEditing
                ? "Si el equipo pertenece a varias líneas, al guardar quedará asociado solo a la seleccionada. Elige «Sin línea asignada» para quitarlo de todas las líneas."
                : "Opcional. Sin línea asignada, el equipo no aparecerá en ninguna línea hasta que lo edites."
            }
          >
            <select
              id="system-line"
              className="select"
              value={resolvedLineId}
              onChange={(event) => {
                setLineId(event.target.value);
                clearFieldError("lineId");
              }}
              aria-invalid={Boolean(fieldErrors.lineId)}
            >
              <option value="">Sin línea asignada</option>
              {lines.map((line) => (
                <option key={line.id} value={line.id}>
                  {line.name} · {line.process}
                </option>
              ))}
            </select>
          </FormField>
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
