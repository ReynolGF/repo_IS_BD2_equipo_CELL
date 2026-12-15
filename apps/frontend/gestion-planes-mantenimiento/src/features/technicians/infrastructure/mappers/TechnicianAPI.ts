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

export interface TechnicianLineAPI {
  id_line: number;
  name: string;
}

export interface TechnicianAuthorizationAPI {
  id_line: number;
  can_generate: boolean;
  can_validate: boolean;
}

export interface TechnicianPlanAPI {
  id_plan: number;
  id_creator_technician: number;
  status:
    | "generated"
    | "validated"
    | "approved"
    | "rejected"
    | "in_execution"
    | "completed";
}

export interface TechnicianTaskAPI {
  id_task: number;
  id_creator_technician: number;
}

/** Convierte usuario + autorizaciones + métricas al modelo del frontend. */
export class TechnicianMapper {
  static toDomain(
    user: TechnicianUserAPI,
    authorizations: TechnicianAuthorizationAPI[],
    lines: TechnicianLineAPI[],
    activePlans: number | null,
    createdTasks: number | null,
  ): Technician {
    const lineIds = authorizations.map((item) => String(item.id_line));
    const lineNames = lineIds
      .map((id) => lines.find((line) => String(line.id_line) === id)?.name)
      .filter((name): name is string => Boolean(name));

    return {
      id: String(user.id_technician),
      name: user.name,
      specialty: user.specialty,
      email: user.email,
      lineIds,
      lineNames,
      activePlans,
      createdTasks,
    };
  }
}

