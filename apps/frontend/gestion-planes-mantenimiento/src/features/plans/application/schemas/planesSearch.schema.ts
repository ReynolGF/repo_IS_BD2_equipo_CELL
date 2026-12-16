/**
 * Esquema Zod de los parámetros de búsqueda de `/plans` (`view`, `q`, `status`, `line`) con valores por defecto tolerantes.
 */

import { z } from "zod";

/**
 * Normaliza los search params del listado de planes: `view` (`board`/`table`, por defecto `board`), texto de búsqueda, estado y línea. Cualquier valor inválido cae a los valores por defecto.
 */
export const plansSearchSchema = z
  .object({
    view: z.enum(["board", "table"]).catch("board"),
    q: z.string().catch(""),
    status: z.string().catch(""),
    line: z.string().catch(""),
  })
  .catch({ view: "board", q: "", status: "", line: "" });
