/**
 * Esquemas Zod de creación y edición de tareas (descripción, equipo, tipo y criticidad).
 */

import { z } from "zod";
import { criticalitySchema, taskTypeSchema } from "#/shared/validations/api.schemas";
import { positiveIntString } from "#/shared/validations/common.schemas";

const taskDescriptionSchema = z
  .string()
  .trim()
  .min(3, "La descripción debe tener al menos 3 caracteres.")
  .max(500, "La descripción no puede superar 500 caracteres.");

const taskTypeFormSchema = taskTypeSchema.extract([
  "preventive",
  "corrective",
  "predictive",
]);

const taskCriticalityFormSchema = criticalitySchema;

/**
 * Esquema Zod de validación para los esquemas de tarea (`createTaskSchema`).
 */
export const createTaskSchema = z
  .object({
    description: taskDescriptionSchema,
    systemId: positiveIntString("Selecciona un elemento válido."),
    type: taskTypeFormSchema,
    criticality: taskCriticalityFormSchema,
  })
  .strict();

/**
 * Esquema Zod de validación para los esquemas de tarea (`updateTaskSchema`).
 */
export const updateTaskSchema = z
  .object({
    id: positiveIntString("Selecciona un elemento válido."),
    description: taskDescriptionSchema.optional(),
    systemId: positiveIntString("Selecciona un elemento válido.").optional(),
    type: taskTypeFormSchema.optional(),
    criticality: taskCriticalityFormSchema.optional(),
  })
  .strict()
  .refine(
    (data) =>
      data.description !== undefined ||
      data.systemId !== undefined ||
      data.type !== undefined ||
      data.criticality !== undefined,
    {
      message: "Indica al menos un campo para modificar.",
      path: ["description"],
    },
  );

/**
 * Datos validados para crear una tarea.
 */
export type CreateTaskDto = z.infer<typeof createTaskSchema>;
/**
 * Datos validados para actualizar una tarea (`id` y al menos un campo).
 */
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
