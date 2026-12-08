import { z } from "zod";

export const loginRequestSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email("Ingresa un correo electrónico válido."),
    password: z
      .string()
      .min(6, "La contraseña debe tener al menos 6 caracteres."),
  })
  .strict();

export type LoginRequestDto = z.infer<typeof loginRequestSchema>;
