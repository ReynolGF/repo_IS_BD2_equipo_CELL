import { z } from "zod";

const title = z.string().trim().min(5).max(140);
const description = z.string().trim().min(10).max(1000);
const taskType = z.enum(["preventive", "corrective", "predictive"]);
const criticality = z.enum(["low", "medium", "high"]);

export const updateTaskSchema = z
  .object({
    id: z.string().min(1),
    title: title.optional(),
    description: description.optional(),
    systemId: z.string().min(1).optional(),
    type: taskType.optional(),
    criticality: criticality.optional(),
  })
  .strict();

export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
