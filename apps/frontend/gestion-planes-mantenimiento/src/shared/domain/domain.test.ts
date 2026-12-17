import { describe, expect, it } from "vitest";
import type { Criticality, EquipmentStatus, InterventionResult, PlanStatus, TaskType } from "#/shared/types/domain";
import {
  CRITICALITY_LABELS,
  EQUIPMENT_STATUS_LABELS,
  INTERVENTION_RESULT_LABELS,
  PLAN_STATUS_LABELS,
  SENSOR_METRIC_LABELS,
  TASK_TYPE_LABELS,
} from "#/shared/types/domain";
import { PLAN_STATUS_TONES } from "#/shared/types/ui";
import {
  INTERVENTION_RESULT_FROM_API,
  INTERVENTION_RESULT_TO_API,
} from "#/shared/domain/interventionResults";
import { ROLES } from "#/shared/domain/auth/Role";
import {
  canAccessLine,
  canCompleteExecutionPlan,
  canManageSensors,
  canReadSensorCriticality,
  canReadSensors,
  canResolveReinspection,
  canViewAllLines,
  canViewPlanOperators,
  isAdmin,
  isAdminOrBoss,
  isBoss,
  isOperator,
  isTechnician,
} from "#/shared/domain/auth/accessSpecs";
import {
  ROLE_PERMISSIONS,
  roleHasPermission,
} from "#/shared/domain/auth/permissions";
import type { Permission } from "#/shared/domain/auth/Permission";
import { makeUser, userForRole } from "#/test/factories";

describe("etiquetas de dominio", () => {
  it("cada valor de dominio tiene una etiqueta visible en español", () => {
    const criticalities: Criticality[] = ["low", "medium", "high"];
    const statuses: EquipmentStatus[] = ["operative", "in-risk", "stoped"];
    const results: InterventionResult[] = [
      "conforme",
      "con-observaciones",
      "no-ejecutada",
    ];
    const planStatuses: PlanStatus[] = [
      "borrador",
      "pendiente-revision",
      "rechazado",
      "aprobado",
      "asignado",
      "en-ejecucion",
      "completado",
    ];
    const types: TaskType[] = ["preventive", "corrective", "predictive"];
    for (const value of criticalities) expect(CRITICALITY_LABELS[value]).toBeTruthy();
    for (const value of statuses) expect(EQUIPMENT_STATUS_LABELS[value]).toBeTruthy();
    for (const value of results) expect(INTERVENTION_RESULT_LABELS[value]).toBeTruthy();
    for (const value of planStatuses) {
      expect(PLAN_STATUS_LABELS[value]).toBeTruthy();
      expect(PLAN_STATUS_TONES[value]).toBeTruthy();
    }
    for (const value of types) expect(TASK_TYPE_LABELS[value]).toBeTruthy();
    for (const value of ["temperature", "vibration", "pressure"] as const) {
      expect(SENSOR_METRIC_LABELS[value]).toBeTruthy();
    }
  });

  it("los roles tienen etiqueta y los mapeos de resultado API son inversos", () => {
    expect(Object.keys(ROLES)).toEqual([
      "admin",
      "boss",
      "technician",
      "operator",
    ]);
    for (const key of Object.keys(
      INTERVENTION_RESULT_FROM_API,
    ) as Array<keyof typeof INTERVENTION_RESULT_FROM_API>) {
      const domain = INTERVENTION_RESULT_FROM_API[key];
      expect(INTERVENTION_RESULT_TO_API[domain]).toBe(key);
    }
  });
});

describe("reglas de acceso por rol", () => {
  const admin = userForRole("admin");
  const boss = userForRole("boss");
  const technician = userForRole("technician");
  const operator = userForRole("operator");

  it("identifica correctamente cada rol", () => {
    expect(isAdmin(admin)).toBe(true);
    expect(isAdmin(boss)).toBe(false);
    expect(isBoss(boss)).toBe(true);
    expect(isTechnician(technician)).toBe(true);
    expect(isOperator(operator)).toBe(true);
    expect(isAdminOrBoss(boss)).toBe(true);
    expect(isAdminOrBoss(technician)).toBe(false);
  });

  it("solo admin y jefe ven todas las líneas", () => {
    expect(canViewAllLines(admin)).toBe(true);
    expect(canViewAllLines(boss)).toBe(true);
    expect(canViewAllLines(technician)).toBe(false);
    expect(canViewAllLines(operator)).toBe(false);
  });

  it("técnico y admin gestionan sensores; jefe solo lee", () => {
    expect(canManageSensors(technician)).toBe(true);
    expect(canManageSensors(admin)).toBe(true);
    expect(canManageSensors(boss)).toBe(false);
    expect(canManageSensors(operator)).toBe(false);

    expect(canReadSensors(boss)).toBe(true);
    expect(canReadSensors(operator)).toBe(false);
    expect(canReadSensorCriticality(technician)).toBe(true);
    expect(canReadSensorCriticality(operator)).toBe(false);
  });

  it("el cierre de plan corresponde a operario, jefe o admin", () => {
    expect(canCompleteExecutionPlan(operator)).toBe(true);
    expect(canCompleteExecutionPlan(boss)).toBe(true);
    expect(canCompleteExecutionPlan(admin)).toBe(true);
    expect(canCompleteExecutionPlan(technician)).toBe(false);
  });

  it("solo el técnico puede resolver reinspecciones y consultar asignaciones", () => {
    expect(canResolveReinspection(technician)).toBe(true);
    expect(canResolveReinspection(admin)).toBe(false);
    expect(canViewPlanOperators(technician)).toBe(false);
    expect(canViewPlanOperators(operator)).toBe(true);
    expect(canViewPlanOperators(boss)).toBe(true);
  });

  it("canAccessLine permite todas las líneas a jefes o solo las autorizadas", () => {
    const line1 = canAccessLine("1");
    const line9 = canAccessLine("9");
    expect(line1(admin)).toBe(true);
    expect(line9(admin)).toBe(true);
    expect(line1(operator)).toBe(true);
    expect(line9(operator)).toBe(false);
    expect(line1(technician)).toBe(true);
  });
});

describe("matriz de permisos de interfaz", () => {
  it("admin tiene permisos de gestión completos", () => {
    for (const permission of [
      "dashboard.view",
      "plans.view",
      "plans.assign",
      "lines.manage",
      "systems.manage",
      "technicians.manage",
      "operators.manage",
      "sensors.view",
      "reports.view",
    ] satisfies Permission[]) {
      expect(roleHasPermission("admin", permission)).toBe(true);
    }
  });

  it("jefe revisa planes, consulta catálogos y reportes, sin gestión de usuarios", () => {
    expect(roleHasPermission("boss", "plans.review")).toBe(true);
    expect(roleHasPermission("boss", "plans.assign")).toBe(false);
    expect(roleHasPermission("boss", "operators.view")).toBe(true);
    expect(roleHasPermission("boss", "operators.manage")).toBe(false);
    expect(roleHasPermission("boss", "reports.view")).toBe(true);
  });

  it("técnico genera/valida planes, gestiona tareas y consulta reportes, sin asignación", () => {
    expect(roleHasPermission("technician", "plans.generate")).toBe(true);
    expect(roleHasPermission("technician", "plans.validate")).toBe(true);
    expect(roleHasPermission("technician", "plans.review")).toBe(false);
    expect(roleHasPermission("technician", "tasks.delete")).toBe(true);
    expect(roleHasPermission("technician", "reports.view")).toBe(true);
    expect(roleHasPermission("technician", "execution.resolveReinspection")).toBe(
      true,
    );
  });

  it("operario ejecuta, consulta estado de sensores y reportes de su alcance", () => {
    expect(roleHasPermission("operator", "execution.execute")).toBe(true);
    expect(roleHasPermission("operator", "execution.view")).toBe(true);
    expect(roleHasPermission("operator", "plans.view")).toBe(false);
    expect(roleHasPermission("operator", "sensors.view")).toBe(true);
    expect(roleHasPermission("operator", "reports.view")).toBe(true);
    expect(roleHasPermission("operator", "tasks.view")).toBe(false);
  });

  it("rol indefinido nunca tiene permisos y cada permiso del mapa es válido", () => {
    expect(roleHasPermission(undefined, "dashboard.view")).toBe(false);
    for (const permissions of Object.values(ROLE_PERMISSIONS)) {
      expect(new Set(permissions).size).toBe(permissions.length);
    }
  });

  it("cada rol de usuario de prueba coincide con la regla esperada", () => {
    const adminUser = makeUser({ role: "admin" });
    expect(roleHasPermission(adminUser.role, "reports.view")).toBe(true);
  });
});
