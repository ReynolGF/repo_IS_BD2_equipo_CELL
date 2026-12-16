import { z } from "zod";
import { positiveIntString } from "#/shared/validations/common.schemas";

export const recordInterventionSchema = z
  .object({
    planId: positiveIntString("El plan seleccionado no es válido."),
    taskId: positiveIntString("La tarea seleccionada no es válida."),
    result: z.enum(["conforme", "con-observaciones", "no-ejecutada"], {
      message: "Selecciona un resultado de intervención válido.",
    }),
    notes: z
      .string()
      .trim()
      .min(1, "Las notas de ejecución son obligatorias.")
      .max(1000, "Las notas no pueden superar 1000 caracteres."),
  })
  .strict();

export const requestInterventionReinspectionSchema = z
  .object({
    interventionId: positiveIntString(
      "La intervención seleccionada no es válida.",
    ),
    reason: z
      .string()
      .trim()
      .min(8, "El motivo debe tener al menos 8 caracteres.")
      .max(1000, "El motivo no puede superar 1000 caracteres."),
    supportTechnicianId: positiveIntString(
      "El técnico de apoyo seleccionado no es válido.",
    ).optional(),
  })
  .strict();

export const resolveReinspectionSchema = z
  .object({
    reinspectionId: positiveIntString(
      "La reinspección seleccionada no es válida.",
    ),
    manualResult: z.enum(["confirmed", "corrected", "discarded"], {
      message: "Selecciona un resultado manual válido.",
    }),
  })
  .strict();

export type RecordInterventionDto = z.infer<typeof recordInterventionSchema>;
export type RequestInterventionReinspectionDto = z.infer<
  typeof requestInterventionReinspectionSchema
>;
export type ResolveReinspectionDto = z.infer<
  typeof resolveReinspectionSchema
>;
