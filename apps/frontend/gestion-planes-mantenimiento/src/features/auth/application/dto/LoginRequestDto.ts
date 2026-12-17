/**
 * Esquema Zod del formulario de inicio de sesión: correo normalizado a minúsculas y contraseña no vacía.
 */

import { z } from "zod";

/**
 * Esquema Zod de validación para el DTO y esquema de inicio de sesión (`loginRequestSchema`).
 */
export const loginRequestSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .min(1, "Ingresa tu correo electrónico.")
      .max(254, "El correo no puede superar 254 caracteres.")
      .email("Ingresa un correo electrónico válido."),
    password: z
      .string()
      .min(1, "Ingresa tu contraseña.")
      .max(128, "La contraseña no puede superar 128 caracteres."),
  })
  .strict();

/**
 * Datos validados de la petición de login (`email`, `password`).
 */
export type LoginRequestDto = z.infer<typeof loginRequestSchema>;
