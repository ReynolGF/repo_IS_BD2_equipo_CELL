/**
 * Esquemas Zod de líneas, planes, asignaciones, intervenciones, reinspecciones y planes del operario.
 */

import { z } from "zod";
import {
  criticalitySchema,
  planStatusSchema,
  taskTypeSchema,
} from "#/shared/validations/api.schemas";

/**
 * Línea de la API con proceso productivo.
 */
export const lineReadSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
  production_process: z.string(),
});

/**
 * Resumen de plan de la API.
 */
export const planReadSchema = z.object({
  id_plan: z.number().int(),
  creation_date: z.string(),
  status: planStatusSchema,
  criticality_level: criticalitySchema,
  preventive_percentage: z.number().int(),
  corrective_percentage: z.number().int(),
  predictive_percentage: z.number().int(),
  system_coverage: z.number().int(),
  total_task_count: z.number().int(),
  id_line: z.number().int(),
  line_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
  id_origin_revision: z.number().int().nullable(),
  is_assigned: z.boolean().default(false),
});

const planTaskSchema = z.object({
  id_task: z.number().int(),
  description: z.string(),
  type: taskTypeSchema,
  criticality_level: criticalitySchema,
  id_equipment: z.number().int(),
  equipment_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
});

const planValidationSchema = z.object({
  id_validation: z.number().int(),
  validation_date: z.string(),
  observations: z.string().nullable(),
  id_technician: z.number().int(),
  technician_name: z.string(),
});

const planRevisionSchema = z.object({
  id_revision: z.number().int(),
  revision_date: z.string(),
  observations: z.string().nullable(),
  decision: z.enum(["approve", "request_new_plan"]),
  new_generation_criteria: z.string().nullable(),
  id_manager: z.number().int(),
  manager_name: z.string(),
});

/**
 * Detalle de plan con tareas, conteos, validaciones y revisiones.
 */
export const planDetailSchema = planReadSchema.extend({
  tasks: z.array(planTaskSchema),
  actual_type_counts: z.record(z.string(), z.number().int()),
  actual_equipment_count: z.number().int(),
  validations: z.array(planValidationSchema),
  revisions: z.array(planRevisionSchema),
});

const assignmentSchema = z.object({
  id_operator: z.number().int(),
  operator_name: z.string(),
  assignment_date: z.string(),
  id_plan: z.number().int(),
});

/**
 * Lista de asignaciones de un plan.
 */
export const assignmentListSchema = z.array(assignmentSchema);

const interventionResultSchema = z.enum([
  "fulfilled",
  "partial",
  "unfulfilled",
]);

/**
 * Intervención de la API.
 */
export const interventionSchema = z.object({
  id_intervention: z.number().int(),
  occurred_at: z.string(),
  result: interventionResultSchema,
  observations: z.string().nullable(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  task_description: z.string(),
  id_operator: z.number().int(),
  operator_name: z.string(),
});

/**
 * Lista de intervenciones.
 */
export const interventionListSchema = z.array(interventionSchema);

/**
 * Reinspección de la API.
 */
export const reinspectionSchema = z.object({
  id_reinspection: z.number().int(),
  request_date: z.string(),
  reason: z.string(),
  status: z.enum(["pending", "attended"]),
  manual_result: z.enum(["confirmed", "corrected", "discarded"]).nullable(),
  resolution_date: z.string().nullable(),
  id_intervention: z.number().int(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  task_description: z.string(),
  id_operator: z.number().int(),
  operator_name: z.string(),
  id_additional_technician: z.number().int().nullable(),
  additional_technician_name: z.string().nullable(),
  id_resolver_technician: z.number().int().nullable(),
  resolver_technician_name: z.string().nullable(),
});

/**
 * Planes del operario agrupados por línea.
 */
export const operatorLinePlansSchema = z.array(
  z.object({
    line: lineReadSchema,
    plans: z.array(
      z.object({
        assignment_date: z.string(),
        plan: planReadSchema,
      }),
    ),
  }),
);
