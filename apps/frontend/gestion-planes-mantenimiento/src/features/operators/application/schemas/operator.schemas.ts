import { z } from "zod";
import {
  emailSchema,
  passwordSchema,
  positiveIntString,
  shiftSchema,
} from "#/shared/validations/common.schemas";

const operatorNameSchema = z
  .string()
  .trim()
  .min(1, "El nombre del operario es obligatorio.")
  .max(150, "El nombre no puede superar 150 caracteres.");

const ageSchema = z
  .number({ message: "La edad debe ser un número." })
  .int("La edad debe ser un número entero.")
  .min(1, "La edad debe ser mayor que 0.")
  .max(120, "La edad no puede superar 120 años.");

const lineIdsSchema = z.array(
  positiveIntString("La línea seleccionada no es válida."),
);

export const createOperatorSchema = z
  .object({
    name: operatorNameSchema,
    email: emailSchema,
    password: passwordSchema,
    age: ageSchema,
    shift: shiftSchema,
    lineIds: lineIdsSchema.optional(),
  })
  .strict();

export const updateOperatorSchema = z
  .object({
    id: positiveIntString("El identificador del operario no es válido."),
    name: operatorNameSchema.optional(),
    email: emailSchema.optional(),
    password: passwordSchema.optional(),
    age: ageSchema.optional(),
    shift: shiftSchema.optional(),
    isActive: z.boolean().optional(),
    lineIds: lineIdsSchema.optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.name !== undefined ||
      value.email !== undefined ||
      value.password !== undefined ||
      value.age !== undefined ||
      value.shift !== undefined ||
      value.isActive !== undefined ||
      value.lineIds !== undefined,
    {
      message: "Indica al menos un campo para modificar.",
      path: ["name"],
    },
  );

export type CreateOperatorDto = z.infer<typeof createOperatorSchema>;
export type UpdateOperatorDto = z.infer<typeof updateOperatorSchema>;
