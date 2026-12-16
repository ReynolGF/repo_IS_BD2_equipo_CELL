/**
 * Modal de alta/edición de línea con validación Zod (`createLineSchema`/`updateLineSchema`), errores por campo y toast de éxito.
 */

import { Loader2, Save } from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import { useToastStore } from "#/app/state/toastStore";
import { Button } from "#/shared/components/Button";
import { FormField } from "#/shared/components/FormField";
import { Modal } from "#/shared/components/Modal";
import { useFormErrors } from "#/shared/hooks/useFormErrors";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import {
  createLineSchema,
  updateLineSchema,
} from "../../application/schemas/line.schemas";
import type { Line } from "../../domain/models/Line";
import { useCreateLine, useUpdateLine } from "../hooks/lineHooks";

interface LineFormModalProps {
  open: boolean;
  line: Line | null;
  onClose: () => void;
}

/**
 * Formulario modal de línea.
 *
 * @param props - `open`, `line` (null para crear) y `onClose`.
 * @returns El modal o `null` si está cerrado. Al montar el contenido reinicia el estado del formulario; usa `useCreateLine`/`useUpdateLine`.
 */
export function LineFormModal({ open, line, onClose }: LineFormModalProps) {
  if (!open) return null;
  return <LineFormContent line={line} onClose={onClose} />;
}

function LineFormContent({
  line,
  onClose,
}: {
  line: Line | null;
  onClose: () => void;
}) {
  const createLine = useCreateLine();
  const updateLine = useUpdateLine();
  const pushToast = useToastStore((state) => state.push);
  const { fieldErrors, setFieldErrors, formError, setFormError, clearFieldError } =
    useFormErrors();
  const [name, setName] = useState(line?.name ?? "");
  const [process, setProcess] = useState(line?.process ?? "");

  const isEditing = Boolean(line);
  const isPending = createLine.isPending || updateLine.isPending;

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    if (line) {
      const validation = validateForm(updateLineSchema, {
        id: line.id,
        name,
        process,
      });
      if (!validation.success) {
        setFieldErrors(validation.errors);
        return;
      }
      setFieldErrors({});
      try {
        await updateLine.mutateAsync(validation.data);
        pushToast({
          tone: "success",
          title: "Línea actualizada",
          description: `${validation.data.name} se actualizó correctamente.`,
        });
        onClose();
      } catch (error) {
        setFormError(getErrorMessage(error));
      }
      return;
    }

    const validation = validateForm(createLineSchema, { name, process });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await createLine.mutateAsync(validation.data);
      pushToast({
        tone: "success",
        title: "Línea creada",
        description: `${validation.data.name} quedó registrada.`,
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
      title={isEditing ? "Editar línea de producción" : "Nueva línea de producción"}
      description={
        isEditing
          ? "Modifica el nombre o el proceso productivo de la línea."
          : "Registra una línea con su proceso productivo."
      }
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={isPending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            form="line-form"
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
                : "Crear línea"}
          </Button>
        </>
      }
    >
      <form
        id="line-form"
        className="formStack"
        onSubmit={handleSubmit}
        noValidate
      >
        <div className="formGrid">
          <FormField
            id="line-name"
            label="Nombre"
            required
            wide
            error={fieldErrors.name}
            hint="Entre 1 y 150 caracteres."
          >
            <input
              id="line-name"
              className="input"
              value={name}
              onChange={(event) => {
                setName(event.target.value);
                clearFieldError("name");
              }}
              placeholder="Ej. Envasado A"
              maxLength={150}
              required
              aria-invalid={Boolean(fieldErrors.name)}
            />
          </FormField>

          <FormField
            id="line-process"
            label="Proceso productivo"
            required
            wide
            error={fieldErrors.process}
            hint={`Entre 1 y 255 caracteres (${process.trim().length}/255).`}
          >
            <textarea
              id="line-process"
              className="textarea"
              value={process}
              onChange={(event) => {
                setProcess(event.target.value);
                clearFieldError("process");
              }}
              placeholder="Describe el proceso productivo de la línea."
              maxLength={255}
              required
              aria-invalid={Boolean(fieldErrors.process)}
            />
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
