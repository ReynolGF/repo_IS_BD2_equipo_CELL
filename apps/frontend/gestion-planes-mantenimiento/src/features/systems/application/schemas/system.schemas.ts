/**
 * Esquemas Zod para crear, actualizar y editar en formulario un sistema/equipo.
 */

import { z } from "zod";
import { positiveIntString } from "#/shared/validations/common.schemas";

const systemNameSchema = z
  .string()
  .trim()
  .min(1, "El nombre del sistema/equipo es obligatorio.")
  .max(150, "El nombre no puede superar 150 caracteres.");

const descriptionSchema = z
  .string()
  .trim()
  .max(500, "La descripción no puede superar 500 caracteres.");

const lineIdSchema = positiveIntString("La línea seleccionada no es válida.");

/**
 * Esquema Zod de validación para los esquemas de sistema/equipo (`createSystemSchema`).
 */
export const createSystemSchema = z
  .object({
    name: systemNameSchema,
    description: descriptionSchema.optional(),
    lineId: lineIdSchema.optional(),
  })
  .strict();

/**
 * Esquema Zod de validación para los esquemas de sistema/equipo (`updateSystemSchema`).
 */
export const updateSystemSchema = z
  .object({
    id: positiveIntString("El identificador del equipo no es válido."),
    name: systemNameSchema.optional(),
    description: descriptionSchema.optional(),
    /** Cadena vacía significa "sin línea asignada". */
    lineId: z.union([z.literal(""), lineIdSchema]).optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.description !== undefined ||
      value.lineId !== undefined,
    {
      message: "Indica al menos un campo para modificar.",
      path: ["name"],
    },
  );

/**
 * Esquema Zod de validación para los esquemas de sistema/equipo (`systemFormSchema`).
 */
export const systemFormSchema = z
  .object({
    name: systemNameSchema,
    description: descriptionSchema,
    lineId: z.union([z.literal(""), lineIdSchema]),
  })
  .strict();

/**
 * Datos validados de creación de equipo (`name`, `description?`, `lineId?`).
 */
export type CreateSystemDto = z.infer<typeof createSystemSchema>;
/**
 * Datos validados de actualización (`id` y al menos un campo; `lineId` vacío significa quitar de todas las líneas).
 */
export type UpdateSystemDto = z.infer<typeof updateSystemSchema>;
