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

export const createSystemSchema = z
  .object({
    name: systemNameSchema,
    description: descriptionSchema.optional(),
    lineId: lineIdSchema.optional(),
  })
  .strict();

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

export const systemFormSchema = z
  .object({
    name: systemNameSchema,
    description: descriptionSchema,
    lineId: z.union([z.literal(""), lineIdSchema]),
  })
  .strict();

export type CreateSystemDto = z.infer<typeof createSystemSchema>;
export type UpdateSystemDto = z.infer<typeof updateSystemSchema>;
