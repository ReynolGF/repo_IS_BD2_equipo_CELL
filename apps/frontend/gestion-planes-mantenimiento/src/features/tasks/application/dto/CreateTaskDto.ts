import { z } from "zod";

const title = z.string().trim().min(5).max(140);
const description = z.string().trim().min(10).max(1000);
const taskType = z.enum(["preventive", "corrective", "predictive"]);
const criticality = z.enum(["low", "medium", "high"]);
const lineId = z.string().trim().min(5).max(20);
const duration = z.number().min(10).max(60);

export const createTaskSchema = z
  .object({
    title,
    description,
    systemId: z.string().min(1),
    type: taskType,
    criticality,
    lineId,
    duration,
  })
  .strict();

export type CreateTaskDto = z.infer<typeof createTaskSchema>;
