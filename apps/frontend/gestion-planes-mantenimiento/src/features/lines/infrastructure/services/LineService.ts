/**
 * Implementación de `LineRepository` contra la API: CRUD de líneas y enriquecimiento con planes activos y cumplimiento calculados a partir de `/plans` y `/plans/{id}/interventions`.
 */

import { ApiError } from "#/shared/errors/ApiError";
import { BaseHttpService } from "#/shared/http/BaseHttpService";
import type { HttpClient } from "#/shared/http/httpClient";
import type { Line } from "../../domain/models/Line";
import type {
  CreateLineCommand,
  LineRepository,
  UpdateLineCommand,
} from "../../domain/repositories/LineRepository";
import { LineMapper } from "../mappers/LineAPI";
import {
  interventionListSchema,
  lineApiSchema,
  linePageSchema,
  operatorLinePlansSchema,
  planPageSchema,
} from "../schemas/lineApi.schema";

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

interface LineStats {
  activePlans: number;
  compliance: number;
}

const ACTIVE_PLAN_STATUSES = new Set(["approved", "in_execution"]);
const INTERVENTION_PLAN_STATUSES = new Set([
  "approved",
  "in_execution",
  "completed",
]);

/**
 * Servicio de líneas.
 *
 * - `getAllLines()` y `getLineById()` consultan `/lines?limit=200` o `/lines/{id}` y calculan métricas con `loadLineStats()`.
 * - `loadLineStats()` lista planes (`GET /plans?limit=200`; si responde 403 —operario— usa `GET /operators/me/plans`), cuenta planes `approved`/`in_execution` por línea y consulta las intervenciones de cada plan final (`approved`, `in_execution`, `completed`) para obtener el % de intervenciones `fulfilled`.
 * - `createLine`, `updateLine` y `deleteLine` mapean al contrato (`production_process`) y validan la respuesta.
 *
 * Efectos: múltiples peticiones por plan (N+1) y listados limitados a 200 líneas/planes.
 */
export class LineService extends BaseHttpService implements LineRepository {
  constructor(http: HttpClient) {
    super(http);
  }

  async createLine(line: CreateLineCommand): Promise<Line> {
    const data = await this.postValidated(
      "/lines",
      { name: line.name, production_process: line.process },
      lineApiSchema,
    );
    return LineMapper.toDomain(data);
  }

  async updateLine(line: UpdateLineCommand): Promise<Line> {
    const payload: { name?: string; production_process?: string } = {};
    if (line.name !== undefined) payload.name = line.name;
    if (line.process !== undefined) payload.production_process = line.process;

    const data = await this.patchValidated(
      `/lines/${line.id}`,
      payload,
      lineApiSchema,
    );
    return LineMapper.toDomain(data);
  }

  async deleteLine(lineId: string): Promise<void> {
    await this.deleteRequest(`/lines/${lineId}`);
  }

  async getLineById(lineId: string): Promise<Line> {
    const [line, stats] = await Promise.all([
      this.getValidated(`/lines/${lineId}`, lineApiSchema),
      this.loadLineStats(),
    ]);
    const current = stats.get(line.id_line);
    return LineMapper.toDomain(
      line,
      current?.activePlans ?? 0,
      current?.compliance ?? 0,
    );
  }

  async getAllLines(): Promise<Line[]> {
    const [page, stats] = await Promise.all([
      this.getValidated("/lines?limit=200", linePageSchema),
      this.loadLineStats(),
    ]);
    return page.items.map((line) => {
      const current = stats.get(line.id_line);
      return LineMapper.toDomain(
        line,
        current?.activePlans ?? 0,
        current?.compliance ?? 0,
      );
    });
  }

  /**
   * Calcula por línea los planes activos y el cumplimiento.
   *
   * Los planes activos son los aprobados o en ejecución. El cumplimiento es el porcentaje de
   * intervenciones cumplidas sobre las registradas en los planes finales de la línea; si aún
   * no hay intervenciones se muestra 0 %. Admin, jefe y técnico usan ``GET /plans``; el operario
   * usa ``GET /operators/me/plans`` porque no tiene permiso sobre el listado general.
   */
  private async loadLineStats(): Promise<Map<number, LineStats>> {
    const plans = await this.loadPlans();
    const stats = new Map<number, LineStats>();
    const ensure = (idLine: number): LineStats => {
      const current = stats.get(idLine) ?? { activePlans: 0, compliance: 0 };
      stats.set(idLine, current);
      return current;
    };

    for (const plan of plans) {
      if (ACTIVE_PLAN_STATUSES.has(plan.status)) {
        ensure(plan.id_line).activePlans += 1;
      }
    }

    const finalPlans = plans.filter((plan) =>
      INTERVENTION_PLAN_STATUSES.has(plan.status),
    );
    const totals = new Map<number, { total: number; fulfilled: number }>();
    await Promise.all(
      finalPlans.map(async (plan) => {
        try {
          const interventions = await this.getValidated(
            `/plans/${plan.id_plan}/interventions`,
            interventionListSchema,
          );
          const current = totals.get(plan.id_line) ?? {
            total: 0,
            fulfilled: 0,
          };
          current.total += interventions.length;
          current.fulfilled += interventions.filter(
            (item) => item.result === "fulfilled",
          ).length;
          totals.set(plan.id_line, current);
        } catch {
          // Sin acceso a las intervenciones del plan no suma al cumplimiento de la línea.
        }
      }),
    );

    for (const [idLine, current] of totals) {
      ensure(idLine).compliance =
        current.total > 0
          ? Math.round((current.fulfilled / current.total) * 100)
          : 0;
    }
    return stats;
  }

  private async loadPlans(): Promise<PlanAPI[]> {
    try {
      const page = await this.getValidated("/plans?limit=200", planPageSchema);
      return page.items;
    } catch (error) {
      if (!(error instanceof ApiError) || error.statusCode !== 403) throw error;
    }

    const groups = await this.getValidated(
      "/operators/me/plans",
      operatorLinePlansSchema,
    );
    return groups.flatMap((group) => group.plans.map((item) => item.plan));
  }
}
