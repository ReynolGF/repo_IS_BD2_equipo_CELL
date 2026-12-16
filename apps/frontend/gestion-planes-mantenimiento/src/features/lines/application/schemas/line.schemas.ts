/**
 * Esquemas Zod para crear y actualizar líneas de producción.
 */

import { z } from "zod";
import { positiveIntString } from "#/shared/validations/common.schemas";

const lineNameSchema = z
  .string()
  .trim()
  .min(1, "El nombre de la línea es obligatorio.")
  .max(150, "El nombre no puede superar 150 caracteres.");

const processSchema = z
  .string()
  .trim()
  .min(1, "El proceso productivo es obligatorio.")
  .max(255, "El proceso no puede superar 255 caracteres.");

/**
 * Esquema Zod de validación para los esquemas de línea (`createLineSchema`).
 */
export const createLineSchema = z
  .object({
    name: lineNameSchema,
    process: processSchema,
  })
  .strict();

/**
 * Esquema Zod de validación para los esquemas de línea (`updateLineSchema`).
 */
export const updateLineSchema = z
  .object({
    id: positiveIntString("El identificador de la línea no es válido."),
    name: lineNameSchema.optional(),
    process: processSchema.optional(),
  })
  .strict()
  .refine(
    (value) => value.name !== undefined || value.process !== undefined,
    {
      message: "Indica al menos un campo para modificar.",
      path: ["name"],
    },
  );

/**
 * Datos validados para crear una línea (`name`, `process`).
 */
export type CreateLineDto = z.infer<typeof createLineSchema>;
/**
 * Datos validados para actualizar una línea (`id` y al menos un campo opcional).
 */
export type UpdateLineDto = z.infer<typeof updateLineSchema>;
