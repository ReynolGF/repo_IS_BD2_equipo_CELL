/**
 * Esquemas Zod de alta y edición de técnicos, con validación cruzada de autorizaciones por línea (si hay líneas, al menos un permiso).
 */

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

/**
 * Autorización por línea con permisos independientes (`can_generate`, `can_validate`), espejo
 * del contrato `PUT /lines/{id}/authorizations/{id_technician}` del backend.
 */
const authorizationInputSchema = z
  .object({
    lineId: positiveIntString("La línea seleccionada no es válida."),
    canGenerate: z.boolean(),
    canValidate: z.boolean(),
  })
  .strict();

const authorizationsSchema = z
  .array(authorizationInputSchema)
  .superRefine((items, ctx) => {
    const seen = new Set<string>();
    items.forEach((item, index) => {
      if (!item.canGenerate && !item.canValidate) {
        ctx.addIssue({
          code: "custom",
          path: [index, "canGenerate"],
          message:
            "Debe concederse al menos un permiso (generar o validar) al autorizar líneas.",
        });
      }
      if (seen.has(item.lineId)) {
        ctx.addIssue({
          code: "custom",
          path: [index, "lineId"],
          message: "Hay líneas repetidas en las autorizaciones.",
        });
      }
      seen.add(item.lineId);
    });
  });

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

/**
 * Esquema Zod de validación para los esquemas de técnico (`createTechnicianSchema`).
 */
export const createTechnicianSchema = z
  .object({
    name: technicianNameSchema,
    email: emailSchema,
    specialty: specialtySchema,
    password: passwordSchema,
    authorizations: authorizationsSchema.optional(),
    lineIds: lineIdsSchema.optional(),
    canGenerate: z.boolean().optional(),
    canValidate: z.boolean().optional(),
  })
  .strict()
  .superRefine(checkAuthorizations);

/**
 * Esquema Zod de validación para los esquemas de técnico (`updateTechnicianSchema`).
 */
export const updateTechnicianSchema = z
  .object({
    id: positiveIntString("El identificador del técnico no es válido."),
    name: technicianNameSchema.optional(),
    email: emailSchema.optional(),
    specialty: specialtySchema.optional(),
    password: passwordSchema.optional(),
    isActive: z.boolean().optional(),
    authorizations: authorizationsSchema.optional(),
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
      value.authorizations === undefined &&
      value.lineIds === undefined
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["name"],
        message: "Indica al menos un campo para modificar.",
      });
    }
  });

/**
 * Datos validados para crear un técnico y sus autorizaciones.
 */
export type CreateTechnicianDto = z.infer<typeof createTechnicianSchema>;
/**
 * Datos validados para actualizar un técnico (incluye `isActive` y autorizaciones).
 */
export type UpdateTechnicianDto = z.infer<typeof updateTechnicianSchema>;
