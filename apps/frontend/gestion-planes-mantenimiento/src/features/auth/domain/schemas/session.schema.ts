/**
 * Esquema Zod con el que `sessionStore` valida la sesión restaurada desde `sessionStorage` al recargar la pestaña.
 */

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

/**
 * Esquema Zod de `Session`. Si la sesión persistida no cumple la forma esperada, el store la descarta y deja `session: null`.
 */
export const sessionSchema = z.object({
  user: sessionUserSchema,
  issuedAt: z.string().min(1),
  expiresAt: z.string().min(1),
});
