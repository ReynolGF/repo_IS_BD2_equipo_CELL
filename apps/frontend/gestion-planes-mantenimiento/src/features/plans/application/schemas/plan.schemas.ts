/**
 * Esquemas Zod de generación, validación, revisión y asignación de planes, incluidas las reglas de porcentajes, cobertura y criterios de rechazo.
 */

import { z } from "zod";
import { isoDateSchema, positiveIntString } from "#/shared/validations/common.schemas";

/**
 * Esquema Zod de identificador positivo de plan serializado como texto.
 */
export const planIdSchema = positiveIntString(
  "El identificador del plan no es válido.",
);

const percentageSchema = z
  .number({ message: "Ingresa un porcentaje válido." })
  .min(0, "El porcentaje no puede ser menor que 0.")
  .max(100, "El porcentaje no puede superar 100.");

const observationsSchema = z
  .string()
  .trim()
  .max(1000, "Las observaciones no pueden superar 1000 caracteres.");

function roundedSum(values: number[]): number {
  return values.reduce((sum, value) => sum + Math.round(value), 0);
}

/**
 * Esquema de generación de plan.
 *
 * Valida porcentajes 0-100 cuya suma redondeada esté entre 99 y 101, cobertura ≥ 1 y ≤ total de tareas, total entre 1 y 500, `taskIds` sin duplicados y estrategia `proximity` o `most_critical`.
 */
export const generatePlanSchema = z
  .object({
    lineId: positiveIntString("Selecciona una línea de producción válida."),
    criticality: z.enum(["low", "medium", "high"], {
      message: "Selecciona la criticidad del plan.",
    }),
    preventivePercentage: percentageSchema,
    correctivePercentage: percentageSchema,
    predictivePercentage: percentageSchema,
    systemCoverage: z
      .number({ message: "Ingresa la cantidad de sistemas a cubrir." })
      .int("La cobertura debe ser un número entero.")
      .min(1, "La cobertura debe ser al menos 1 sistema."),
    totalTaskCount: z
      .number({ message: "Ingresa la cantidad de tareas." })
      .int("La cantidad de tareas debe ser un número entero.")
      .min(1, "Debe haber al menos 1 tarea.")
      .max(500, "La cantidad de tareas no puede superar 500."),
    originRevisionId: positiveIntString(
      "La revisión de origen no es válida.",
    ).optional(),
    taskIds: z
      .array(positiveIntString("Hay una tarea con identificador inválido."))
      .min(1, "Selecciona al menos una tarea.")
      .optional(),
    strategy: z
      .enum(["proximity", "most_critical"], {
        message: "La estrategia de selección no es válida.",
      })
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    const sum = roundedSum([
      value.preventivePercentage,
      value.correctivePercentage,
      value.predictivePercentage,
    ]);
    if (sum < 99 || sum > 101) {
      ctx.addIssue({
        code: "custom",
        path: ["preventivePercentage"],
        message: `La distribución redondeada suma ${sum}%; debe estar entre 99% y 101%.`,
      });
    }
    if (value.systemCoverage > value.totalTaskCount) {
      ctx.addIssue({
        code: "custom",
        path: ["systemCoverage"],
        message: "La cobertura no puede superar la cantidad total de tareas.",
      });
    }
    if (
      value.taskIds &&
      new Set(value.taskIds).size !== value.taskIds.length
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["taskIds"],
        message: "Hay tareas repetidas en la selección.",
      });
    }
  });

/**
 * Esquema de validación de plan (`planId`, `observations` opcional de hasta 1000 caracteres).
 */
export const validatePlanSchema = z
  .object({
    planId: planIdSchema,
    observations: observationsSchema.optional(),
  })
  .strict();

/**
 * Esquema de revisión del jefe.
 *
 * `decision` es `aprobar` o `rechazar`; al rechazar exige `newGenerationCriteria` y al aprobar lo prohíbe.
 */
export const reviewPlanSchema = z
  .object({
    planId: planIdSchema,
    decision: z.enum(["aprobar", "rechazar"], {
      message: "Selecciona una decisión válida.",
    }),
    observations: observationsSchema.optional(),
    newGenerationCriteria: z
      .string()
      .trim()
      .max(2000, "Los criterios no pueden superar 2000 caracteres.")
      .optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (value.decision === "rechazar" && !value.newGenerationCriteria) {
      ctx.addIssue({
        code: "custom",
        path: ["newGenerationCriteria"],
        message:
          "Indica los criterios con los que debe elaborarse el plan nuevo.",
      });
    }
    if (value.decision === "aprobar" && value.newGenerationCriteria) {
      ctx.addIssue({
        code: "custom",
        path: ["newGenerationCriteria"],
        message: "Los criterios solo se indican al pedir un plan nuevo.",
      });
    }
  });

/**
 * Esquema de asignación individual (`planId`, `operatorId`, `assignmentDate` ISO `YYYY-MM-DD`).
 */
export const assignPlanSchema = z
  .object({
    planId: planIdSchema,
    operatorId: positiveIntString("El operario seleccionado no es válido."),
    assignmentDate: isoDateSchema,
  })
  .strict();

/**
 * Esquema del formulario de asignación múltiple (`planId` y lista no vacía de `operatorIds`).
 */
export const assignPlanFormSchema = z
  .object({
    planId: planIdSchema,
    operatorIds: z
      .array(positiveIntString("El operario seleccionado no es válido."))
      .min(1, "Selecciona al menos un operario compatible."),
  })
  .strict();

/**
 * Datos validados para generar un plan.
 */
export type GeneratePlanDto = z.infer<typeof generatePlanSchema>;
/**
 * Datos validados para validar un plan.
 */
export type ValidatePlanDto = z.infer<typeof validatePlanSchema>;
/**
 * Datos validados para revisar un plan.
 */
export type ReviewPlanDto = z.infer<typeof reviewPlanSchema>;
/**
 * Datos validados para asignar un plan a un operario.
 */
export type AssignPlanDto = z.infer<typeof assignPlanSchema>;
