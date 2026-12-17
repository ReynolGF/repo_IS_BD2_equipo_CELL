/**
 * Contenedor de campo de formulario que asocia etiqueta, control, texto de ayuda o mensaje de error accesible.
 */

import type { ReactNode } from "react";

interface FormFieldProps {
  /** Id del control; también se usa para los ids de error y ayuda. */
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: ReactNode;
  wide?: boolean;
  children: ReactNode;
}

/** Campo de formulario con etiqueta, control y mensaje de error o ayuda. */
export function FormField({
  id,
  label,
  required = false,
  error,
  hint,
  wide = false,
  children,
}: FormFieldProps) {
  return (
    <div className={wide ? "field formGridFull" : "field"}>
      <label className="label" htmlFor={id}>
        {label}
        {required ? <span className="required"> *</span> : null}
      </label>
      {children}
      {error ? (
        <span id={`${id}-error`} className="errorText" role="alert">
          {error}
        </span>
      ) : hint ? (
        <span id={`${id}-hint`} className="hint">
          {hint}
        </span>
      ) : null}
    </div>
  );
}
