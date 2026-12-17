/**
 * Esquemas Zod del filtro de reportes: línea opcional y periodo de 30, 90 o 365 días; incluye variante para parches de filtro.
 */

import { z } from "zod";

const reportDays = z.union([z.literal(30), z.literal(90), z.literal(365)], {
  message: "El período debe ser de 30, 90 o 365 días.",
});

const reportLineId = z
  .string()
  .trim()
  .regex(/^[1-9]\d*$/, "La línea seleccionada no es válida.");

/**
 * Esquema Zod del filtro de consulta (`lineId?` numérico positivo en texto, `days` 30/90/365
 * y `lineIds?` con las líneas visibles del rol para acotar los reportes en el cliente).
 */
export const reportFilterSchema = z
  .object({
    lineId: reportLineId.optional(),
    days: reportDays,
    lineIds: z.array(reportLineId).optional(),
  })
  .strict();

/**
 * Esquema Zod para actualizar filtros desde la UI (`lineId` vacío permitido para "todas las líneas").
 */
export const reportFilterPatchSchema = z
  .object({
    lineId: z.union([z.literal(""), reportLineId]).optional(),
    days: reportDays.optional(),
  })
  .strict();
