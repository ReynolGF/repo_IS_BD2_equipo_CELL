import { ApiError } from "#/shared/errors/ApiError";
import { HttpClient } from "#/shared/http/httpClient";
import type { Line } from "../../domain/models/Line";
import type { CreateLineCommand } from "../../domain/repositories/CreateLineCommand";
import type { LineRepository } from "../../domain/repositories/LineRepository";
import type { UpdateLineCommand } from "../../domain/repositories/UpdateLineCommand";
import { LineMapper, type LineAPI } from "../mappers/LineAPI";

const httpClient = new HttpClient();

interface Page<T> {
  items: T[];
  total: number;
  limit: number;
  offset: number;
}

interface PlanAPI {
  id_plan: number;
  id_line: number;
  status:
    | "generated"
    | "validated"
    | "approved"
    | "rejected"
    | "in_execution"
    | "completed";
}

interface OperatorLinePlansAPI {
  line: { id_line: number };
  plans: Array<{ plan: PlanAPI }>;
}

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);

export class LineService implements LineRepository {
  async createLine(line: CreateLineCommand): Promise<Line> {
    const { data } = await httpClient.post<LineAPI>("/lines", {
      name: line.name,
      production_process: line.process,
    });
    return LineMapper.toDomain(data);
  }

  async updateLine(line: UpdateLineCommand): Promise<Line> {
    const payload: { name?: string; production_process?: string } = {};
    if (line.name !== undefined) payload.name = line.name;
    if (line.process !== undefined) payload.production_process = line.process;

    const { data } = await httpClient.patch<LineAPI>(
      `/lines/${line.id}`,
      payload,
    );
    return LineMapper.toDomain(data);
  }

  async deleteLine(lineId: string): Promise<void> {
    await httpClient.delete(`/lines/${lineId}`);
  }

  async getLineById(lineId: string): Promise<Line> {
    const [{ data }, activePlans] = await Promise.all([
      httpClient.get<LineAPI>(`/lines/${lineId}`),
      this.loadActivePlanCounts(),
    ]);
    return LineMapper.toDomain(
      data,
      activePlans === null ? null : (activePlans.get(data.id_line) ?? 0),
    );
  }

  async getAllLines(): Promise<Line[]> {
    const [{ data }, activePlans] = await Promise.all([
      httpClient.get<Page<LineAPI>>("/lines?limit=200"),
      this.loadActivePlanCounts(),
    ]);
    return data.items.map((line) =>
      LineMapper.toDomain(
        line,
        activePlans === null ? null : (activePlans.get(line.id_line) ?? 0),
      ),
    );
  }

  /**
   * Cuenta los planes aprobados o en ejecución por línea.
   *
   * Admin, jefe y técnico usan ``GET /plans``. El operario no tiene permiso sobre ese endpoint,
   * así que se usa ``GET /operators/me/plans``. Si ninguno responde, se devuelve ``null`` para
   * que la interfaz muestre “No disponible” en vez de un cero falso.
   */
  private async loadActivePlanCounts(): Promise<Map<number, number> | null> {
    const plans = await this.loadPlans();
    if (plans === null) return null;

    const counts = new Map<number, number>();
    for (const plan of plans) {
      if (ACTIVE_PLAN_STATUSES.has(plan.status)) {
        counts.set(plan.id_line, (counts.get(plan.id_line) ?? 0) + 1);
      }
    }
    return counts;
  }

  private async loadPlans(): Promise<PlanAPI[] | null> {
    try {
      const { data } = await httpClient.get<Page<PlanAPI>>("/plans?limit=200");
      return data.items;
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 403) return null;
    }

    try {
      const { data } =
        await httpClient.get<OperatorLinePlansAPI[]>("/operators/me/plans");
      return data.flatMap((group) => group.plans.map((item) => item.plan));
    } catch {
      return null;
    }
  }
}
