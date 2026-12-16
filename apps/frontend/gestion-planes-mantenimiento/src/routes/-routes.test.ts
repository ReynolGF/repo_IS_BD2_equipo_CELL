import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { Route as RootRoute } from "./__root";
import { Route as LoginRoute } from "./login";
import { Route as AuthenticatedRoute } from "./_authenticated";
import { Route as DashboardRoute } from "./_authenticated/index";
import { Route as LinesRoute } from "./_authenticated/lines";
import { Route as OperatorsRoute } from "./_authenticated/operators";
import { Route as ReportsRoute } from "./_authenticated/reports";
import { Route as ShiftsRoute } from "./_authenticated/shifts";
import { Route as SystemsRoute } from "./_authenticated/systems";
import { Route as TasksRoute } from "./_authenticated/tasks";
import { Route as TechniciansRoute } from "./_authenticated/technicians";
import { Route as ExecutionLayoutRoute } from "./_authenticated/execution";
import { Route as ExecutionIndexRoute } from "./_authenticated/execution/index";
import { Route as ReinspectionsRoute } from "./_authenticated/execution/reinspections";
import { Route as PlansLayoutRoute } from "./_authenticated/plans/index";
import { Route as PlanDetailRoute } from "./_authenticated/plans/$planId";
import { Route as ReportsIndexRoute } from "./_authenticated/reports/index";
import { Route as GeneratedPlansRoute } from "./_authenticated/reports/generated-plans";
import { Route as MostExecutedTasksRoute } from "./_authenticated/reports/most-executed-tasks";
import { Route as ValidatedPlansRoute } from "./_authenticated/reports/validated-plans";
import { Route as OperatorPerformanceRoute } from "./_authenticated/reports/operator-performance";
import { Route as PlanPerformanceRoute } from "./_authenticated/reports/plan-performance";
import { Route as CriticalityReinspectionsRoute } from "./_authenticated/reports/criticality-reinspections";
import { Route as SensorsLayoutRoute } from "./_authenticated/sensors/index";
import { Route as SensorsReadingsRoute } from "./_authenticated/sensors/readings";
import { getRouter } from "../router";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { sessionStorageTokenStorage } from "#/shared/infrastructure/sessionStorageTokenStorage";
import { makeSession, makeUser } from "#/test/factories";

beforeEach(() => {
  useSessionStore.setState({ session: null });
  sessionStorageTokenStorage.clearTokens();
});

afterEach(() => {
  sessionStorage.clear();
});

function runBeforeLoad(route: { options: { beforeLoad?: (args: never) => unknown } }) {
  return route.options.beforeLoad?.({} as never);
}

function redirectTarget(error: unknown): string | undefined {
  const value = error as {
    options?: { to?: string };
    to?: string;
  };
  return value.options?.to ?? value.to;
}

describe("protección de rutas", () => {
  it("/_authenticated redirige a /login sin sesión activa", () => {
    let caught: unknown;
    try {
      runBeforeLoad(AuthenticatedRoute);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeDefined();
    expect(redirectTarget(caught)).toBe("/login");
  });

  it("/_authenticated permite el paso con sesión y token vigentes", () => {
    useSessionStore.setState({
      session: makeSession({
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      }),
    });
    sessionStorageTokenStorage.storeAccessToken("token-demo");
    expect(() => runBeforeLoad(AuthenticatedRoute)).not.toThrow();
  });

  it("/login permite el paso sin sesión y redirige al panel con sesión activa", () => {
    expect(() => runBeforeLoad(LoginRoute)).not.toThrow();
    useSessionStore.setState({
      session: makeSession({
        expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
      }),
    });
    sessionStorageTokenStorage.storeAccessToken("token-demo");
    let caught: unknown;
    try {
      runBeforeLoad(LoginRoute);
    } catch (error) {
      caught = error;
    }
    expect(redirectTarget(caught)).toBe("/");
  });

  it("la raíz declara outlet, 404 y página de error", () => {
    expect(typeof RootRoute.options.component).toBe("function");
    expect(typeof RootRoute.options.notFoundComponent).toBe("function");
    expect(typeof RootRoute.options.errorComponent).toBe("function");
  });
});

describe("permisos declarados por ruta", () => {
  const cases: Array<[string, { options: { staticData?: { permission?: string } } }, string]> = [
    ["/", DashboardRoute, "dashboard.view"],
    ["/lines", LinesRoute, "lines.view"],
    ["/operators", OperatorsRoute, "operators.view"],
    ["/reports", ReportsRoute, "reports.view"],
    ["/shifts", ShiftsRoute, "shifts.view"],
    ["/systems", SystemsRoute, "systems.view"],
    ["/tasks", TasksRoute, "tasks.view"],
    ["/technicians", TechniciansRoute, "technicians.view"],
    ["/execution", ExecutionLayoutRoute, "execution.view"],
    ["/plans", PlansLayoutRoute, "plans.view"],
    ["/plans/$planId", PlanDetailRoute, "plans.view"],
    ["/sensors", SensorsLayoutRoute, "sensors.view"],
    ["/sensors/readings", SensorsReadingsRoute, "sensors.view"],
  ];

  it.each(cases)("%s exige %s", (_path, route, permission) => {
    expect(route.options.staticData?.permission).toBe(permission);
  });

  it("las rutas hijas de reportes y ejecución delegan en el permiso del layout", () => {
    const childRoutes = [
      ReportsIndexRoute,
      GeneratedPlansRoute,
      MostExecutedTasksRoute,
      ValidatedPlansRoute,
      OperatorPerformanceRoute,
      PlanPerformanceRoute,
      CriticalityReinspectionsRoute,
      ReinspectionsRoute,
      ExecutionIndexRoute,
    ];
    for (const route of childRoutes) {
      expect(route.options.staticData).toBeUndefined();
      expect(typeof route.options.component).toBe("function");
    }
  });

  it("todas las rutas exponen un componente renderizable", () => {
    const routes = [
      DashboardRoute,
      LinesRoute,
      OperatorsRoute,
      ShiftsRoute,
      SystemsRoute,
      TasksRoute,
      TechniciansRoute,
      PlanDetailRoute,
      PlansLayoutRoute,
      SensorsLayoutRoute,
      SensorsReadingsRoute,
    ];
    for (const route of routes) {
      expect(typeof route.options.component).toBe("function");
    }
  });
});

function validateSearch(
  route: { options: { validateSearch?: unknown } },
  search: Record<string, unknown>,
) {
  const validator = route.options.validateSearch as
    | ((input: Record<string, unknown>) => unknown)
    | undefined;
  return validator?.(search);
}

describe("validación de search params en rutas", () => {
  it("/plans normaliza search inválido a valores por defecto", () => {
    expect(validateSearch(PlansLayoutRoute, {})).toEqual({
      view: "board",
      q: "",
      status: "",
      line: "",
    });
    expect(
      validateSearch(PlansLayoutRoute, {
        view: "table",
        q: "abc",
        status: "aprobado",
        line: "1",
      }),
    ).toEqual({
      view: "table",
      q: "abc",
      status: "aprobado",
      line: "1",
    });
  });

  it("/execution valida que el plan sea numérico", () => {
    expect(validateSearch(ExecutionIndexRoute, { plan: "12" })).toEqual({
      plan: "12",
    });
    expect(validateSearch(ExecutionIndexRoute, { plan: "abc" })).toEqual({
      plan: "",
    });
  });

  it("/sensors normaliza search inválido", () => {
    expect(
      validateSearch(SensorsLayoutRoute, {
        system: "10",
        line: "1",
        range: "7d",
        metric: "pressure",
      }),
    ).toEqual({ system: "10", line: "1", range: "7d", metric: "pressure" });
    expect(
      validateSearch(SensorsLayoutRoute, {
        system: 1,
        range: "48h",
        metric: "otra",
      }),
    ).toEqual({ system: "", line: "", range: "24h", metric: "vibration" });
  });
});

describe("router", () => {
  it("getRouter crea una instancia con el árbol de rutas", () => {
    const router = getRouter();
    expect(router).toBeDefined();
    expect(router.options.routeTree).toBeDefined();
    expect(router.state.location.pathname).toBe("/");
    const session = makeSession({
      user: makeUser({ role: "admin" }),
      expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
    });
    expect(session.user.role).toBe("admin");
  });
});
