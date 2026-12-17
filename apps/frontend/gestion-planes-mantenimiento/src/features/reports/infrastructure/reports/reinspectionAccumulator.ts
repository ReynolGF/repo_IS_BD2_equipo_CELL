/**
 * Acumulador de intervenciones por línea para el reporte de criticidad, cumplimiento y reinspecciones: totales por criticidad y tipo, tareas, operarios y sumas para la correlación de Pearson.
 */

import type { Criticality, TaskType } from "#/shared/types/domain";
import type {
  LineReinspectionBullet,
  LineReinspectionSection,
  LineReinspectionTaskType,
  ReinspectionGapRow,
  ReinspectionTaskRow,
} from "../../domain/entities/reports";
import type { ReportInterventionAPI, ReportPlanTaskAPI } from "../mappers/ReportAPI";
import {
  CRITICALITY_DISPLAY_ORDER,
  TASK_TYPES,
  asString,
  describeCorrelation,
  mapCriticality,
  mapShift,
  mapTaskType,
  round1,
  type ShiftKey,
} from "./reportUtils";

interface TaskAccumulation {
  taskId: string;
  title: string;
  type: TaskType;
  criticality: Criticality;
  system: string;
  authorName: string;
  assigned: number;
  completed: number;
}

interface OperatorAccumulation {
  id: string;
  name: string;
  interventions: number;
  fulfilled: number;
}

/**
 * Estructura mutable de acumulación por línea (contadores por criticidad/tipo, tareas, operarios y sumas de Pearson).
 */
export interface LineAccumulator {
  criticality: Record<Criticality, { total: number; completed: number }>;
  types: Record<TaskType, { total: number; completed: number }>;
  tasks: Map<string, TaskAccumulation>;
  operators: Map<string, OperatorAccumulation>;
  n: number;
  sumX: number;
  sumY: number;
  sumXX: number;
  sumYY: number;
  sumXY: number;
}

/**
 * Crea un acumulador de línea vacío.
 *
 * @returns `LineAccumulator` inicializado a ceros y mapas vacíos.
 */
export function createLineAccumulator(): LineAccumulator {
  return {
    criticality: {
      high: { total: 0, completed: 0 },
      medium: { total: 0, completed: 0 },
      low: { total: 0, completed: 0 },
    },
    types: {
      preventive: { total: 0, completed: 0 },
      corrective: { total: 0, completed: 0 },
      predictive: { total: 0, completed: 0 },
    },
    tasks: new Map(),
    operators: new Map(),
    n: 0,
    sumX: 0,
    sumY: 0,
    sumXX: 0,
    sumYY: 0,
    sumXY: 0,
  };
}

/** Suma una intervención a las métricas de su línea. */
export function accumulateIntervention(
  acc: LineAccumulator,
  task: ReportPlanTaskAPI,
  intervention: ReportInterventionAPI,
): void {
  const criticality = mapCriticality(task.criticality_level);
  const type = mapTaskType(task.type);
  const fulfilled = intervention.result === "fulfilled";

  acc.criticality[criticality].total += 1;
  if (fulfilled) acc.criticality[criticality].completed += 1;
  acc.types[type].total += 1;
  if (fulfilled) acc.types[type].completed += 1;

  const taskId = String(task.id_task);
  const taskItem = acc.tasks.get(taskId) ?? {
    taskId,
    title: asString(task.description, "Sin descripción"),
    type,
    criticality,
    system: asString(task.equipment_name, "—"),
    authorName: asString(task.creator_name, "—"),
    assigned: 0,
    completed: 0,
  };
  taskItem.assigned += 1;
  if (fulfilled) taskItem.completed += 1;
  acc.tasks.set(taskId, taskItem);

  const x = criticality === "high" ? 3 : criticality === "medium" ? 2 : 1;
  const y = fulfilled ? 1 : 0;
  acc.n += 1;
  acc.sumX += x;
  acc.sumY += y;
  acc.sumXX += x * x;
  acc.sumYY += y * y;
  acc.sumXY += x * y;

  const operatorId = String(intervention.id_operator);
  const operatorName = asString(intervention.operator_name, "—");
  const operatorItem = acc.operators.get(operatorId) ?? {
    id: operatorId,
    name: operatorName,
    interventions: 0,
    fulfilled: 0,
  };
  operatorItem.interventions += 1;
  if (fulfilled) operatorItem.fulfilled += 1;
  acc.operators.set(operatorId, operatorItem);
}

/**
 * Contexto para construir la sección de una línea (nombre, reinspecciones por operario, turnos y conteo de operarios por turno).
 */
export interface LineSectionContext {
  lineName: string;
  reinspectionCountByLineOperator: Map<string, number>;
  operatorShiftMap: Map<string, ShiftKey>;
  globalOperatorShift: Map<string, ShiftKey>;
  shiftCounts?: Record<ShiftKey, number>;
}

/** Construye la sección de una línea a partir de lo acumulado en sus planes finales. */
export function buildLineSection(
  acc: LineAccumulator,
  context: LineSectionContext,
): LineReinspectionSection | null {
  const {
    lineName,
    reinspectionCountByLineOperator,
    operatorShiftMap,
    globalOperatorShift,
    shiftCounts,
  } = context;

  const bullets: LineReinspectionBullet[] = CRITICALITY_DISPLAY_ORDER.map(
    (criticality) => {
      const stat = acc.criticality[criticality];
      return {
        criticality,
        total: stat.total,
        completed: stat.completed,
        rate: stat.total > 0 ? round1((stat.completed * 100) / stat.total) : 0,
      };
    },
  );
  const total = bullets.reduce((sum, item) => sum + item.total, 0);
  const completed = bullets.reduce((sum, item) => sum + item.completed, 0);
  const taskTypes: LineReinspectionTaskType[] = TASK_TYPES.map((type) => {
    const stat = acc.types[type];
    return {
      type,
      total: stat.total,
      completed: stat.completed,
      rate: stat.total > 0 ? round1((stat.completed * 100) / stat.total) : 0,
    };
  }).filter((item) => item.total > 0);
  const tasks: ReinspectionTaskRow[] = [...acc.tasks.values()]
    .map((item) => ({
      taskId: item.taskId,
      title: item.title,
      lineName,
      system: item.system,
      type: item.type,
      criticality: item.criticality,
      authorName: item.authorName,
      assigned: item.assigned,
      completed: item.completed,
      nonCompliance: round1(100 - (item.completed * 100) / item.assigned),
    }))
    .sort(
      (a, b) =>
        b.nonCompliance - a.nonCompliance ||
        b.assigned - a.assigned ||
        a.taskId.localeCompare(b.taskId, "es", { numeric: true }),
    )
    .slice(0, 10);

  let coefficient: number | null = null;
  if (acc.n > 0) {
    const numerator = acc.n * acc.sumXY - acc.sumX * acc.sumY;
    const denominator = Math.sqrt(
      (acc.n * acc.sumXX - acc.sumX * acc.sumX) *
        (acc.n * acc.sumYY - acc.sumY * acc.sumY),
    );
    coefficient =
      denominator > 0
        ? Math.round((numerator / denominator) * 1000) / 1000
        : null;
  }
  const correlation =
    acc.n > 0
      ? {
          interventions: acc.n,
          coefficient,
          interpretation: describeCorrelation(coefficient),
        }
      : null;

  const resolveShift = (operatorId: string) =>
    operatorShiftMap.get(operatorId) ??
    globalOperatorShift.get(operatorId) ??
    null;

  const gaps: ReinspectionGapRow[] = [];
  for (const operator of acc.operators.values()) {
    const reinspectionCount =
      reinspectionCountByLineOperator.get(`${lineName}|${operator.id}`) ?? 0;
    if (reinspectionCount <= 0) continue;
    const shiftKey = resolveShift(operator.id);
    const operatorRate =
      operator.interventions > 0
        ? round1((operator.fulfilled * 100) / operator.interventions)
        : 0;
    let shiftInterventions = 0;
    let shiftFulfilled = 0;
    if (shiftKey) {
      for (const other of acc.operators.values()) {
        if (resolveShift(other.id) === shiftKey) {
          shiftInterventions += other.interventions;
          shiftFulfilled += other.fulfilled;
        }
      }
    }
    const shiftAverage =
      shiftInterventions > 0
        ? round1((shiftFulfilled * 100) / shiftInterventions)
        : 0;
    const difference = round1(operatorRate - shiftAverage);
    gaps.push({
      operatorId: `${lineName}|${operator.name}`,
      operatorName: operator.name,
      shiftName: shiftKey ? mapShift(shiftKey) : "—",
      operatorRate,
      shiftAverage,
      gap: round1(Math.abs(difference)),
      reinspections: reinspectionCount,
      shiftOperators: shiftKey ? (shiftCounts?.[shiftKey] ?? null) : null,
    });
  }
  gaps.sort((a, b) => a.operatorName.localeCompare(b.operatorName, "es"));

  if (total <= 0 && gaps.length === 0 && tasks.length === 0) return null;
  return {
    lineId: lineName,
    lineName,
    correlation,
    total,
    completed,
    rate: total > 0 ? round1((completed * 100) / total) : 0,
    bullets,
    taskTypes,
    tasks,
    gaps,
  };
}
