import { z } from "zod";
import { pageSchema } from "#/shared/validations/api.schemas";

const reportColumnTypeSchema = z.enum([
  "text",
  "number",
  "percent",
  "date",
  "boolean",
]);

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

export const reportLinePageSchema = pageSchema(reportLineSchema);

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

export const reportInterventionListSchema = z.array(reportInterventionSchema);

const reportAssignmentSchema = z.object({
  id_operator: z.number().int(),
  operator_name: z.string(),
  assignment_date: z.string(),
  id_plan: z.number().int(),
});

export const reportAssignmentListSchema = z.array(reportAssignmentSchema);

const lineOperatorSchema = z.object({
  id_operator: z.number().int(),
  id_user: z.number().int(),
  name: z.string(),
  shift: z.string(),
  is_active: z.boolean(),
});

export const lineOperatorListSchema = z.array(lineOperatorSchema);

export const reportReinspectionSchema = z.object({
  id_reinspection: z.number().int(),
  request_date: z.string(),
  id_plan: z.number().int(),
  id_task: z.number().int(),
  id_operator: z.number().int(),
  operator_name: z.string(),
});

export const reportTechnicianSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  occupation: z.literal("technician"),
  is_active: z.boolean(),
  id_technician: z.number().int().nullable(),
});

export const reportOperatorShiftSchema = z.object({
  id_operator: z.number().int().nullable(),
  shift: z.string().nullable(),
});
