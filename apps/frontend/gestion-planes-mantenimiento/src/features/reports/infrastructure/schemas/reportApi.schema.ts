/**
 * Esquemas Zod de la respuesta genérica de reportes y de los recursos auxiliares (líneas, planes, tareas, validaciones, intervenciones, asignaciones, operarios, reinspecciones, técnicos y turnos).
 */

import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

const reportColumnTypeSchema = z.enum([
  "text",
  "number",
  "percent",
  "date",
  "boolean",
]);

/**
 * Esquema Zod de la respuesta `Report` del backend (tablas con columnas tipadas y gráfico opcional).
 */
export const backendReportSchema = z.object({
  title: z.string(),
  generated_at: z.string(),
  filters: z.record(z.string(), z.unknown()),
  tables: z.array(
    z.object({
      name: z.string(),
      title: z.string(),
      columns: z.array(
        z.object({
          key: z.string(),
          label: z.string(),
          type: reportColumnTypeSchema,
        }),
      ),
      rows: z.array(z.record(z.string(), z.unknown())),
    }),
  ),
  chart: z
    .object({
      kind: z.enum(["bar", "line"]),
      title: z.string(),
      labels: z.array(z.string()),
      series: z.array(
        z.object({
          name: z.string(),
          values: z.array(z.number().nullable()),
        }),
      ),
    })
    .nullable(),
});

const reportLineSchema = z.object({
  id_line: z.number().int(),
  name: z.string(),
});

/**
 * Página de líneas.
 */
export const reportLinePageSchema = pageSchema(reportLineSchema);

/**
 * Resumen de plan usado en reportes.
 */
export const reportPlanSummarySchema = z.object({
  id_plan: z.number().int(),
  creation_date: z.string(),
  status: z.string(),
  criticality_level: z.string(),
  id_line: z.number().int(),
  line_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
});

const reportPlanTaskSchema = z.object({
  id_task: z.number().int(),
  description: z.string(),
  type: z.string(),
  criticality_level: z.string(),
  id_equipment: z.number().int(),
  equipment_name: z.string(),
  id_creator_technician: z.number().int(),
  creator_name: z.string(),
});

const reportPlanValidationSchema = z.object({
  id_validation: z.number().int().optional(),
  validation_date: z.string().optional(),
  observations: z.string().nullable().optional(),
  id_technician: z.number().int(),
  technician_name: z.string(),
});

/**
 * Detalle de plan con tareas y validaciones.
 */
export const reportPlanDetailSchema = reportPlanSummarySchema.extend({
  tasks: z.array(reportPlanTaskSchema),
  validations: z.array(reportPlanValidationSchema),
});

const reportInterventionSchema = z.object({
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
export const reportInterventionListSchema = z.array(reportInterventionSchema);

const reportAssignmentSchema = z.object({
  id_operator: z.number().int(),
  operator_name: z.string(),
  assignment_date: z.string(),
  id_plan: z.number().int(),
});

/**
 * Lista de asignaciones de un plan.
 */
export const reportAssignmentListSchema = z.array(reportAssignmentSchema);

const lineOperatorSchema = z.object({
  id_operator: z.number().int(),
  id_user: z.number().int(),
  name: z.string(),
  shift: z.string(),
  is_active: z.boolean(),
});

/**
 * Operarios de una línea.
 */
export const lineOperatorListSchema = z.array(lineOperatorSchema);

/**
 * Reinspección reducida.
 */
export const reportReinspectionSchema = z.object({
  id_reinspection: z.number().int(),
  request_date: z.string(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  id_operator: z.number().int(),
  operator_name: z.string(),
});

/**
 * Planes del operario agrupados por línea (`GET /operators/me/plans`), usados como
 * alternativa a `GET /plans` (al que el operario no tiene acceso) en los reportes.
 */
export const reportOperatorLinePlansSchema = z.array(
  z.object({
    line: z.object({
      id_line: z.number().int(),
      name: z.string(),
      production_process: z.string(),
    }),
    plans: z.array(
      z.object({
        assignment_date: z.string(),
        plan: reportPlanSummarySchema,
      }),
    ),
  }),
);

/**
 * Operario reducido a `id_operator` y `shift`.
 */
export const reportOperatorShiftSchema = z.object({
  id_operator: z.number().int().nullable(),
  shift: z.string().nullable(),
});
