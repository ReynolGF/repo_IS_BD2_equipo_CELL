/**
 * Estado reutilizable de errores de formulario: errores por campo y error general de envío.
 */

import { useState } from "react";

/**
 * Mapa de mensajes de error indexado por nombre de campo.
 */
export type FieldErrors = Record<string, string>;

/** Estado de errores de un formulario: errores por campo y error general de envío. */
export function useFormErrors() {
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      if (!(field in current)) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  return {
    fieldErrors,
    setFieldErrors,
    formError,
    setFormError,
    clearFieldError,
  };
}
