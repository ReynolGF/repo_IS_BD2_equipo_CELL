import { z } from "zod";

const sessionUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().min(1),
  role: z.enum(["admin", "boss", "technician", "operator"]),
  lineIds: z.array(z.string()),
  generateLineIds: z.array(z.string()).optional(),
  validateLineIds: z.array(z.string()).optional(),
  technicianId: z.string().optional(),
  operatorId: z.string().optional(),
});

export const sessionSchema = z.object({
  user: sessionUserSchema,
  issuedAt: z.string().min(1),
  expiresAt: z.string().min(1),
});
