import type { Role } from "#/shared/domain/auth/Role";
import type { DashboardSummary } from "../models/DashboardSummary";

export interface DashboardScope {
  role: Role;
  lineIds: string[];
  operatorId?: string;
}

export interface DashboardRepository {
  getSummary(scope: DashboardScope): Promise<DashboardSummary>;
}
