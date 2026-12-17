/**
 * Esquemas Zod de páginas, detalle, intervenciones y asignaciones de planes.
 */

import { z } from "zod";
import {
  criticalitySchema,
  pageSchema,
  planStatusSchema,
  taskTypeSchema,
} from "#/shared/validations/api.schemas";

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

const planRevisionSchema = z.object({
  id_revision: z.number().int(),
  revision_date: z.string(),
  observations: z.string().nullable(),
  decision: z.enum(["approve", "request_new_plan"]),
  new_generation_criteria: z.string().nullable(),
  id_manager: z.number().int(),
  manager_name: z.string(),
});

const planValidationSchema = z.object({
  id_validation: z.number().int(),
  validation_date: z.string(),
  observations: z.string().nullable(),
  id_technician: z.number().int(),
  technician_name: z.string(),
});

const planSummarySchema = z.object({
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
  // Estado visual «asignado» derivado por el backend; si la API aún no lo envía, se asume false.
  is_assigned: z.boolean().default(false),
});

/**
 * Página de planes (`GET /plans`).
 */
export const planPageSchema = pageSchema(planSummarySchema);

/**
 * Detalle de plan con tareas, conteos reales, validaciones y revisiones.
 */
export const planDetailSchema = planSummarySchema.extend({
  tasks: z.array(planTaskSchema),
  actual_type_counts: z.record(z.string(), z.number().int()),
  actual_equipment_count: z.number().int(),
  validations: z.array(planValidationSchema),
  revisions: z.array(planRevisionSchema),
});

const planInterventionSchema = z.object({
  id_intervention: z.number().int(),
  occurred_at: z.string(),
  result: z.enum(["fulfilled", "partial", "unfulfilled"]),
  observations: z.string().nullable(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  task_description: z.string(),
  id_operator: z.number().int(),
  operator_name: z.string(),
});

/**
 * Lista de intervenciones de un plan.
 */
export const planInterventionListSchema = z.array(planInterventionSchema);

/**
 * Asignación de plan a operario.
 */
export const planAssignmentSchema = z.object({
  id_operator: z.number().int(),
  operator_name: z.string(),
  assignment_date: z.string(),
  id_plan: z.number().int(),
});

/**
 * Lista de asignaciones de un plan.
 */
export const planAssignmentListSchema = z.array(planAssignmentSchema);
