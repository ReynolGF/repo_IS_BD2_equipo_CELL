/**
 * Mapper de usuario técnico, autorizaciones y métricas al modelo `Technician`.
 */

import type { Technician } from "../../domain/models/Technician";

/** Usuario técnico tal como lo devuelve ``GET /users?occupation=technician``. */
export interface TechnicianUserAPI {
  id_user: number;
  name: string;
  email: string;
  occupation: "technician";
  is_active: boolean;
  id_technician: number;
  specialty: string;
}

/**
 * Línea mínima (`id_line`, `name`).
 */
export interface TechnicianLineAPI {
  id_line: number;
  name: string;
}

/**
 * Autorización por línea (`id_line`, `can_generate`, `can_validate`).
 */
export interface TechnicianAuthorizationAPI {
  id_line: number;
  can_generate: boolean;
  can_validate: boolean;
}

/**
 * Convierte usuario + autorizaciones + métricas al modelo del frontend.
 *
 * Conserva cada autorización por línea en `authorizations` (con nombre de línea resuelto) y
 * calcula los agregados `lineIds`, `lineNames`, `canGenerate` y `canValidate`.
 */
export class TechnicianMapper {
  static toDomain(
    user: TechnicianUserAPI,
    authorizations: TechnicianAuthorizationAPI[],
    lines: TechnicianLineAPI[],
    activePlans: number | null,
    createdTasks: number | null,
  ): Technician {
    const linesById = new Map(
      lines.map((line) => [String(line.id_line), line.name]),
    );
    const lineIds = authorizations.map((item) => String(item.id_line));
    const lineNames = lineIds
      .map((id) => linesById.get(id))
      .filter((name): name is string => Boolean(name));
    const mappedAuthorizations = authorizations.map((item) => {
      const lineId = String(item.id_line);
      return {
        lineId,
        lineName: linesById.get(lineId) ?? `Línea ${lineId}`,
        canGenerate: item.can_generate,
        canValidate: item.can_validate,
      };
    });

    return {
      id: String(user.id_technician),
      name: user.name,
      specialty: user.specialty,
      email: user.email,
      isActive: user.is_active,
      lineIds,
      lineNames,
      authorizations: mappedAuthorizations,
      canGenerate:
        authorizations.length > 0
          ? authorizations.every((item) => item.can_generate)
          : true,
      canValidate:
        authorizations.length > 0
          ? authorizations.every((item) => item.can_validate)
          : true,
      activePlans,
      createdTasks,
    };
  }
}
