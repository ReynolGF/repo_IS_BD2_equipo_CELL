import { z } from "zod";

export const loginResponseSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string().min(1),
  expires_in: z.number().int().positive(),
});

export const userApiSchema = z.object({
  id_user: z.number().int(),
  name: z.string(),
  email: z.string(),
  occupation: z.enum([
    "administrator",
    "plant_manager",
    "technician",
    "operator",
  ]),
  is_active: z.boolean(),
  id_technician: z.number().int().nullable().optional(),
  specialty: z.string().nullable().optional(),
  id_operator: z.number().int().nullable().optional(),
  age: z.number().int().nullable().optional(),
  shift: z.enum(["morning", "afternoon", "night"]).nullable().optional(),
  id_manager: z.number().int().nullable().optional(),
  id_admin: z.number().int().nullable().optional(),
});

const lineIdItemSchema = z.object({
  id_line: z.number().int(),
});

export const lineIdListSchema = z.array(lineIdItemSchema);

const authorizationItemSchema = z.object({
  id_line: z.number().int(),
  can_generate: z.boolean(),
  can_validate: z.boolean(),
});

export const authorizationListSchema = z.array(authorizationItemSchema);

export const lineIdPageSchema = z.object({
  items: z.array(lineIdItemSchema),
  total: z.number().int(),
  limit: z.number().int(),
  offset: z.number().int(),
});
