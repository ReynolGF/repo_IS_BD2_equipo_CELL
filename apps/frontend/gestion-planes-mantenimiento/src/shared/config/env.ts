/**
 * Lectura y validación con Zod de las variables de entorno de Vite. Solo usa `VITE_API_URL` (por defecto `http://localhost:8000`).
 */

import { z } from "zod";

const DEFAULT_API_URL = "http://localhost:8000";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

const envSchema = z.object({
  VITE_API_URL: z
    .string()
    .trim()
    .refine(
      isHttpUrl,
      "VITE_API_URL debe ser una URL http(s) válida, por ejemplo http://localhost:8000.",
    ),
});

type AppEnv = z.infer<typeof envSchema>;

/**
 * Valida las variables de entorno del frontend. Es una función pura para poder probarla
 * fácilmente con Vitest más adelante.
 */
function parseEnv(raw: { VITE_API_URL?: unknown }): AppEnv {
  const value =
    typeof raw.VITE_API_URL === "string" && raw.VITE_API_URL.trim()
      ? raw.VITE_API_URL.trim()
      : DEFAULT_API_URL;
  const result = envSchema.safeParse({ VITE_API_URL: value });
  if (!result.success) {
    const detail = result.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Configuración del frontend inválida: ${detail}`);
  }
  return result.data;
}

/**
 * Variables de entorno validadas del frontend.
 *
 * `VITE_API_URL` debe ser una URL `http(s)` válida o se usa `http://localhost:8000`. Si la variable existe con un valor inválido, el módulo lanza un `Error` durante la carga (falla temprana).
 */
export const env: AppEnv = parseEnv(import.meta.env);
