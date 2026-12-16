import { z } from "zod";
import {
  emailSchema,
  passwordSchema,
  positiveIntString,
} from "#/shared/validations/common.schemas";

const technicianNameSchema = z
  .string()
  .trim()
  .min(1, "El nombre del técnico es obligatorio.")
  .max(150, "El nombre no puede superar 150 caracteres.");

const specialtySchema = z
  .string()
  .trim()
  .min(1, "La especialidad es obligatoria.")
  .max(150, "La especialidad no puede superar 150 caracteres.");

const lineIdsSchema = z.array(
  positiveIntString("La línea seleccionada no es válida."),
);

function checkAuthorizations(
  value: {
    lineIds?: string[];
    canGenerate?: boolean;
    canValidate?: boolean;
  },
  ctx: z.RefinementCtx,
): void {
  if (
    value.lineIds &&
    value.lineIds.length > 0 &&
    value.canGenerate === false &&
    value.canValidate === false
  ) {
    ctx.addIssue({
      code: "custom",
      path: ["canGenerate"],
      message:
        "Debe concederse al menos un permiso (generar o validar) al autorizar líneas.",
    });
  }
}

export const createTechnicianSchema = z
  .object({
    name: technicianNameSchema,
    email: emailSchema,
    specialty: specialtySchema,
    password: passwordSchema,
    lineIds: lineIdsSchema.optional(),
    canGenerate: z.boolean().optional(),
    canValidate: z.boolean().optional(),
  })
  .strict()
  .superRefine(checkAuthorizations);

export const updateTechnicianSchema = z
  .object({
    id: positiveIntString("El identificador del técnico no es válido."),
    name: technicianNameSchema.optional(),
    email: emailSchema.optional(),
    specialty: specialtySchema.optional(),
    password: passwordSchema.optional(),
    isActive: z.boolean().optional(),
    lineIds: lineIdsSchema.optional(),
    canGenerate: z.boolean().optional(),
    canValidate: z.boolean().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    checkAuthorizations(value, ctx);
    if (
      value.name === undefined &&
      value.email === undefined &&
      value.specialty === undefined &&
      value.password === undefined &&
      value.isActive === undefined &&
      value.lineIds === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: "Indica al menos un campo para modificar.",
      });
    }
  });

export type CreateTechnicianDto = z.infer<typeof createTechnicianSchema>;
export type UpdateTechnicianDto = z.infer<typeof updateTechnicianSchema>;
