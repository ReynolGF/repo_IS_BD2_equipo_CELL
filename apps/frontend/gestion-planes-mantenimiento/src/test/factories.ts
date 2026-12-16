import type { SessionUser } from "#/shared/domain/auth/SessionUser";
import type { Role } from "#/shared/domain/auth/Role";
import type {
  Criticality,
  EquipmentStatus,
  InterventionResult,
  PlanStatus,
  TaskType,
} from "#/shared/types/domain";
import type { Line } from "#/features/lines/domain/models/Line";
import type { System } from "#/features/systems/domain/models/System";
import type { Operator } from "#/features/operators/domain/models/Operator";
import type { Technician } from "#/features/technicians/domain/models/Technician";
import type { Task } from "#/features/tasks/domain/models/entities/Task";
import type { Shift } from "#/features/shifts/domain/models/Shift";
import type {
  Plan,
  PlanTask,
} from "#/features/plans/domain/entities/plan";
import type {
  ExecutionIntervention,
  ExecutionPlan,
  ExecutionReinspection,
  ExecutionTask,
} from "#/features/execution/domain/entities/executionPlan";
import type {
  LiveSensorSnapshot,
  SensorSeries,
} from "#/features/sensores/domain/entities/sensorSeries";
import type {
  ReadingStatsRow,
  RejectedReadingsPage,
  SystemOperationalStatus,
  SystemReadingsPage,
} from "#/features/sensores/domain/entities/sensorReading";
import type { Session } from "#/features/auth/domain/models/Session";
import type {
  GeneratedPlanReport,
  ExecutedTaskReport,
  ValidatedPlanReport,
  OperatorSeverityReport,
  PlanPerformanceReport,
  CriticalityReinspectionReport,
} from "#/features/reports/domain/entities/reports";

export function makeUser(overrides: Partial<SessionUser> = {}): SessionUser {
  return {
    id: "1",
    name: "Ana Pérez",
    email: "ana@plantasur.demo",
    role: "admin",
    lineIds: ["1", "2"],
    ...overrides,
  };
}

export function makeSession(overrides: Partial<Session> = {}): Session {
  return {
    user: makeUser(),
    issuedAt: new Date("2026-06-01T10:00:00.000Z").toISOString(),
    expiresAt: new Date("2099-01-01T00:00:00.000Z").toISOString(),
    ...overrides,
  };
}

export function userForRole(
  role: Role,
  overrides: Partial<SessionUser> = {},
): SessionUser {
  const base: Record<Role, Partial<SessionUser>> = {
    admin: { name: "Admin Planta", lineIds: ["1", "2"] },
    boss: { name: "Jefe Planta", lineIds: ["1", "2"] },
    technician: {
      name: "Tecnico Campo",
      lineIds: ["1"],
      technicianId: "10",
      generateLineIds: ["1"],
      validateLineIds: ["1"],
    },
    operator: {
      name: "Operario Turno",
      lineIds: ["1"],
      operatorId: "20",
    },
  };
  return makeUser({ role, ...base[role], ...overrides });
}

export function makeLine(overrides: Partial<Line> = {}): Line {
  return {
    id: "1",
    name: "Línea 1",
    process: "Envasado",
    equipment: [
      { id: "10", name: "Bomba", status: "operative" },
      { id: "11", name: "Motor", status: "in-risk" },
    ],
    equipmentCount: 2,
    atRiskCount: 1,
    activePlans: 1,
    compliance: 80,
    ...overrides,
  };
}

export function makeSystem(overrides: Partial<System> = {}): System {
  return {
    id: "10",
    name: "Bomba centrífuga",
    description: "Bomba principal",
    lineId: "1",
    lineName: "Línea 1",
    lineIds: ["1"],
    lineNames: ["Línea 1"],
    criticality: "high",
    status: "operative",
    statusUpdatedAt: new Date("2026-06-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function makeOperator(overrides: Partial<Operator> = {}): Operator {
  return {
    id: "20",
    name: "Carlos Operario",
    email: "carlos@plantasur.demo",
    isActive: true,
    age: 32,
    shiftId: "morning",
    shiftName: "Mañana",
    lineIds: ["1"],
    lineNames: ["Línea 1"],
    compliance: 75,
    assignedPlans: 2,
    reinspections: 1,
    ...overrides,
  };
}

export function makeTechnician(
  overrides: Partial<Technician> = {},
): Technician {
  return {
    id: "10",
    name: "Laura Técnica",
    specialty: "Mecánica",
    email: "laura@plantasur.demo",
    isActive: true,
    lineIds: ["1"],
    lineNames: ["Línea 1"],
    authorizations: [
      {
        lineId: "1",
        lineName: "Línea 1",
        canGenerate: true,
        canValidate: true,
      },
    ],
    canGenerate: true,
    canValidate: true,
    activePlans: 1,
    createdTasks: 3,
    ...overrides,
  };
}

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: "100",
    title: null,
    description: "Revisar rodamientos",
    systemId: "10",
    systemName: "Bomba centrífuga",
    lineId: "1",
    lineName: "Línea 1",
    type: "preventive",
    criticality: "medium",
    createdById: "10",
    createdByName: "Laura Técnica",
    duration: null,
    timesExecuted: 2,
    createdAt: null,
    usageCount: 1,
    ...overrides,
  };
}

export function makeShift(overrides: Partial<Shift> = {}): Shift {
  return {
    id: "morning",
    name: "Mañana",
    operators: [
      { id: "20", name: "Carlos Operario", compliance: 75 },
      { id: "21", name: "Diana Operaria", compliance: 95 },
    ],
    lineNames: ["Línea 1"],
    activePlans: 2,
    averageCompliance: 85,
    reinspections: 1,
    ...overrides,
  };
}

export function makePlanTask(overrides: Partial<PlanTask> = {}): PlanTask {
  return {
    taskId: "100",
    title: "Revisar rodamientos",
    equipmentId: "10",
    equipmentName: "Bomba centrífuga",
    type: "preventive",
    criticality: "medium",
    assigneeId: null,
    assigneeName: null,
    completed: false,
    result: null,
    completedAt: null,
    ...overrides,
  };
}

export function makePlan(overrides: Partial<Plan> = {}): Plan {
  return {
    id: "7",
    code: "PM-2026-007",
    lineId: "1",
    lineName: "Línea 1",
    createdAt: "2026-06-01T10:00:00.000Z",
    createdByName: "Laura Técnica",
    status: "borrador",
    criticality: "medium",
    parameters: {
      preventiveShare: 50,
      correctiveShare: 30,
      predictiveShare: 20,
      systemCoverage: 80,
      totalTasks: 5,
    },
    progress: 0,
    tasks: [makePlanTask()],
    reviews: [],
    assignedOperators: [],
    validations: [],
    ...overrides,
  };
}

export function makeExecutionTask(
  overrides: Partial<ExecutionTask> = {},
): ExecutionTask {
  return {
    id: "100",
    title: "Revisar rodamientos",
    equipmentName: "Bomba centrífuga",
    type: "preventive",
    criticality: "medium",
    completed: false,
    ...overrides,
  };
}

export function makeReinspection(
  overrides: Partial<ExecutionReinspection> = {},
): ExecutionReinspection {
  return {
    id: "500",
    planId: "7",
    planCode: "PM-2026-007",
    taskId: "100",
    taskTitle: "Revisar rodamientos",
    operatorId: "20",
    operatorName: "Carlos Operario",
    lineId: "1",
    lineName: "Línea 1",
    reason: "Requiere verificación adicional",
    status: "pendiente",
    createdAt: new Date("2026-06-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function makeExecutionPlan(
  overrides: Partial<ExecutionPlan> = {},
): ExecutionPlan {
  return {
    id: "7",
    code: "PM-2026-007",
    lineName: "Línea 1",
    status: "en-ejecucion",
    progress: 0,
    tasks: [makeExecutionTask(), makeExecutionTask({ id: "101", title: "Cambiar sello" })],
    operators: ["Carlos Operario"],
    reinspections: [],
    ...overrides,
  };
}

export function makeIntervention(
  overrides: Partial<ExecutionIntervention> = {},
): ExecutionIntervention {
  return {
    id: "300",
    planId: "7",
    planCode: "PM-2026-007",
    taskId: "100",
    taskTitle: "Revisar rodamientos",
    operatorId: "20",
    operatorName: "Carlos Operario",
    lineId: "1",
    lineName: "Línea 1",
    result: "conforme",
    notes: "Sin novedades",
    createdAt: new Date("2026-06-01T10:00:00.000Z"),
    ...overrides,
  };
}

export function makeSensorSeries(
  overrides: Partial<SensorSeries> = {},
): SensorSeries {
  return {
    id: "10:vibration",
    systemId: "10",
    systemName: "Bomba centrífuga",
    systemCode: null,
    lineId: "1",
    lineName: "Línea 1",
    metric: "vibration",
    unit: "mm/s",
    threshold: 4.5,
    points: [
      { timestamp: new Date("2026-06-01T10:00:00.000Z"), value: 2 },
      { timestamp: new Date("2026-06-01T11:00:00.000Z"), value: 4 },
    ],
    ...overrides,
  };
}

export function makeLiveSnapshot(
  overrides: Partial<LiveSensorSnapshot> = {},
): LiveSensorSnapshot {
  return {
    timestamp: new Date("2026-06-01T10:00:00.000Z"),
    systems: [
      {
        systemId: "10",
        metrics: {
          temperature: {
            seriesId: "10:temperature",
            value: 60,
            unit: "°C",
            threshold: 75,
            status: "normal",
            updatedAt: new Date("2026-06-01T10:00:00.000Z"),
          },
          vibration: {
            seriesId: "10:vibration",
            value: 5,
            unit: "mm/s",
            threshold: 4.5,
            status: "warning",
            updatedAt: new Date("2026-06-01T10:00:00.000Z"),
          },
          pressure: {
            seriesId: "10:pressure",
            value: 600,
            unit: "kPa",
            threshold: 700,
            status: "normal",
            updatedAt: new Date("2026-06-01T10:00:00.000Z"),
          },
        },
      },
    ],
    ...overrides,
  };
}

export function makeReadingsPage(
  overrides: Partial<SystemReadingsPage> = {},
): SystemReadingsPage {
  const measuredAt = new Date("2026-06-01T10:00:00.000Z");
  return {
    items: [
      {
        idSystem: "10",
        sensorType: "temperature",
        measuredAt,
        value: 61.5,
      },
      {
        idSystem: "10",
        sensorType: "vibration",
        measuredAt,
        value: 2.25,
      },
      {
        idSystem: "10",
        sensorType: "pressure",
        measuredAt,
        value: 550,
      },
    ],
    total: 3,
    limit: 50,
    offset: 0,
    ...overrides,
  };
}

export function makeRejectedPage(
  overrides: Partial<RejectedReadingsPage> = {},
): RejectedReadingsPage {
  return {
    items: [
      {
        idSystem: "10",
        receivedAt: new Date("2026-06-01T10:00:00.000Z"),
        reason: "Fuera de rango",
        raw: '{"value":9999}',
      },
    ],
    total: 1,
    limit: 20,
    offset: 0,
    ...overrides,
  };
}

export function makeStatsRow(
  overrides: Partial<ReadingStatsRow> = {},
): ReadingStatsRow {
  return {
    idSystem: "10",
    sensorType: "temperature",
    periodStart: new Date("2026-06-01T10:00:00.000Z"),
    count: 10,
    min: 50,
    max: 70,
    avg: 60,
    ...overrides,
  };
}

export function makeStatus(
  overrides: Partial<SystemOperationalStatus> = {},
): SystemOperationalStatus {
  return {
    idSystem: "10",
    operationalStatus: "operational",
    statusDate: new Date("2026-06-01T10:00:00.000Z"),
    source: "database",
    ...overrides,
  };
}

export function makeGeneratedPlansReport(
  overrides: Partial<GeneratedPlanReport> = {},
): GeneratedPlanReport {
  return {
    rows: [
      {
        id: "7",
        code: "PM-2026-007",
        lineName: "Línea 1",
        createdByName: "Laura Técnica",
        createdAt: new Date("2026-06-01T10:00:00.000Z"),
        status: "borrador",
        criticality: "medium",
        preventiveShare: 50,
        correctiveShare: 30,
        predictiveShare: 20,
        systemCoverage: 5,
        totalTasks: 10,
        tasksCount: 10,
        balance: true,
        systems: ["Bomba"],
      },
    ],
    chart: [{ label: "Línea 1", value: 1 }],
    summary: { plans: 1, tasks: 10, lines: 1 },
    ...overrides,
  };
}

export function makeExecutedTasksReport(
  overrides: Partial<ExecutedTaskReport> = {},
): ExecutedTaskReport {
  return {
    rows: [
      {
        taskId: "100",
        title: "Revisar rodamientos",
        type: "preventive",
        criticality: "high",
        equipmentName: "Bomba",
        lineName: "Línea 1",
        creatorName: "Laura Técnica",
        planCodes: ["PM-2026-007"],
        lastExecutedAt: new Date("2026-06-01T10:00:00.000Z"),
        executions: 3,
        fulfilled: 2,
        complianceRate: 66.7,
      },
    ],
    chart: [
      { label: "Alta", value: 3 },
      { label: "Media", value: 0 },
      { label: "Baja", value: 0 },
    ],
    equipment: [
      { name: "Bomba", lineName: "Línea 1", counts: { high: 3, medium: 0, low: 0 } },
    ],
    summary: { tasks: 1, executions: 3, systems: 1 },
    ...overrides,
  };
}

export function makeValidatedPlansReport(
  overrides: Partial<ValidatedPlanReport> = {},
): ValidatedPlanReport {
  return {
    rows: [
      {
        planId: "7",
        planCode: "PM-2026-007",
        planStatus: "pendiente-revision",
        planCreatedAt: new Date("2026-06-01T10:00:00.000Z"),
        planCreatedByName: "Laura Técnica",
        planCriticality: "medium",
        lineName: "Línea 1",
        reviewerId: "10",
        reviewerName: "Laura Técnica",
        reviewedAt: new Date("2026-06-02T10:00:00.000Z"),
        observations: "Todo correcto",
      },
    ],
    chart: [{ label: "Laura Técnica", value: 1 }],
    summary: {
      validated: 1,
      reviewers: 1,
      latest: new Date("2026-06-02T10:00:00.000Z"),
    },
    ...overrides,
  };
}

export function makeOperatorSeverityReport(
  overrides: Partial<OperatorSeverityReport> = {},
): OperatorSeverityReport {
  return {
    rows: [
      {
        planId: "7",
        planCode: "PM-2026-007",
        lineName: "Línea 1",
        operatorId: "20",
        operatorName: "Carlos Operario",
        criticality: "high",
        tasks: 2,
        completed: 1,
        compliance: 50,
        taskCompliance: 50,
      },
    ],
    severityGroups: [
      {
        criticality: "high",
        operators: [
          { name: "Carlos Operario", assigned: 2, completed: 1, rate: 50 },
        ],
      },
      { criticality: "medium", operators: [] },
      { criticality: "low", operators: [] },
    ],
    summary: { operators: 1, assigned: 2, completed: 1 },
    ...overrides,
  };
}

export function makePlanPerformanceReport(
  overrides: Partial<PlanPerformanceReport> = {},
): PlanPerformanceReport {
  return {
    plans: [
      {
        id: "7",
        code: "PM-2026-007",
        name: null,
        lineName: "Línea 1",
        status: "aprobado",
        createdAt: new Date("2026-06-01T10:00:00.000Z"),
        createdByName: "Laura Técnica",
        reasons: [],
        systemsCovered: 1,
        systemsCoverageRequested: 2,
        total: 3,
        systems: [
          { name: "Bomba", counts: { high: 1, medium: 1, low: 1 } },
        ],
        mix: [
          { type: "preventive", value: 2 },
          { type: "corrective", value: 1 },
          { type: "predictive", value: 0 },
        ],
        systemShare: [{ name: "Bomba", value: 3 }],
      },
    ],
    rows: [
      {
        planId: "7",
        planCode: "PM-2026-007",
        lineName: "Línea 1",
        systemName: "Bomba",
        tasks: 3,
        counts: { high: 1, medium: 1, low: 1 },
      },
    ],
    summary: { plans: 1, tasks: 3, systems: 1 },
    ...overrides,
  };
}

export function makeCriticalityReport(
  overrides: Partial<CriticalityReinspectionReport> = {},
): CriticalityReinspectionReport {
  return {
    lines: [
      {
        lineId: "1",
        lineName: "Línea 1",
        correlation: {
          interventions: 4,
          coefficient: 0.9,
          interpretation: "fuerte positiva",
        },
        total: 4,
        completed: 3,
        rate: 75,
        bullets: [
          { criticality: "high", total: 2, completed: 2, rate: 100 },
          { criticality: "medium", total: 2, completed: 1, rate: 50 },
          { criticality: "low", total: 0, completed: 0, rate: 0 },
        ],
        taskTypes: [
          { type: "preventive", total: 4, completed: 3, rate: 75 },
        ],
        tasks: [],
        gaps: [],
      },
    ],
    summary: { lines: 1, interventions: 4, reinspections: 0 },
    ...overrides,
  };
}

export function roleLabel(role: Role): string {
  return role;
}

export type { Criticality, EquipmentStatus, InterventionResult, PlanStatus, TaskType };
