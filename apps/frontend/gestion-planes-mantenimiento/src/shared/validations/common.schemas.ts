/**
 * Reglas Zod reutilizadas por formularios y casos de uso: identificadores numéricos positivos, fechas ISO, correo, contraseña y turnos.
 */

import { z } from "zod";

/** Identificador numérico positivo serializado como texto (ids del dominio frontend). */
export const positiveIntString = (message = "Identificador inválido.") =>
  z
    .string()
    .trim()
    .regex(/^[1-9]\d*$/, message);

/** Fecha calendario en formato ISO ``YYYY-MM-DD``. */
export const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "La fecha debe tener el formato AAAA-MM-DD.")
  .refine((value) => {
    const [year, month, day] = value.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day));
    return (
      date.getUTCFullYear() === year &&
      date.getUTCMonth() === month - 1 &&
      date.getUTCDate() === day
    );
  }, "La fecha no es válida.");

/** Correo electrónico normalizado a minúsculas y sin espacios extremos. */
export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(1, "Ingresa el correo electrónico.")
  .max(254, "El correo no puede superar 254 caracteres.")
  .email("Ingresa un correo electrónico válido.");

/** Contraseña de usuario según el backend (mínimo 8, máximo 128). */
export const passwordSchema = z
  .string()
  .min(8, "La contraseña debe tener al menos 8 caracteres.")
  .max(128, "La contraseña no puede superar 128 caracteres.");

/** Turnos válidos del backend. */
export const shiftSchema = z.enum(["morning", "afternoon", "night"], {
  message: "Selecciona un turno válido.",
});
