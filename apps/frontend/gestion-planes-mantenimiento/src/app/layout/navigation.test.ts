import { describe, expect, it } from "vitest";
import { getPageTitle, NAV_SECTIONS } from "./navigation";

describe("navigation", () => {
  it("resuelve títulos de todas las rutas principales", () => {
    expect(getPageTitle("/")).toBe("Panel de operación");
    expect(getPageTitle("/login")).toBe("Iniciar sesión");
    expect(getPageTitle("/plans")).toBe("Planes de mantenimiento");
    expect(getPageTitle("/tasks")).toBe("Catálogo de tareas");
    expect(getPageTitle("/lines")).toBe("Líneas de producción");
    expect(getPageTitle("/systems")).toBe("Sistemas y equipos");
    expect(getPageTitle("/technicians")).toBe("Técnicos");
    expect(getPageTitle("/operators")).toBe("Operarios");
    expect(getPageTitle("/shifts")).toBe("Turnos");
    expect(getPageTitle("/execution")).toBe("Ejecución operativa");
    expect(getPageTitle("/sensors")).toBe("Sensores y estado");
    expect(getPageTitle("/reports")).toBe("Reportes");
  });

  it("resuelve títulos derivados por prefijo", () => {
    expect(getPageTitle("/plans/123")).toBe("Detalle del plan");
    expect(getPageTitle("/execution/reinspections")).toBe("Reinspecciones");
    expect(getPageTitle("/sensors/readings")).toBe("Lecturas de sensores");
    expect(getPageTitle("/reports/generated-plans")).toBe("Reporte");
  });

  it("usa el título base para rutas desconocidas", () => {
    expect(getPageTitle("/desconocida")).toBe("MantenIA");
    expect(getPageTitle("")).toBe("MantenIA");
  });

  it("define las secciones y permisos esperados de la navegación", () => {
    expect(NAV_SECTIONS.map((section) => section.name)).toEqual([
      "Operación",
      "Gestión",
      "Inteligencia",
    ]);
    const routes = NAV_SECTIONS.flatMap((section) => section.routes);
    expect(routes.map((route) => route.to)).toEqual([
      "/",
      "/plans",
      "/execution",
      "/tasks",
      "/lines",
      "/systems",
      "/technicians",
      "/operators",
      "/shifts",
      "/sensors",
      "/reports",
    ]);
    const byPath = Object.fromEntries(routes.map((route) => [route.to, route]));
    expect(byPath["/plans"]?.permission).toBe("plans.view");
    expect(byPath["/plans"]?.badge).toBe("pendingReview");
    expect(byPath["/execution"]?.badge).toBe("openReinspections");
    expect(byPath["/reports"]?.permission).toBe("reports.view");
    expect(byPath["/sensors"]?.permission).toBe("sensors.view");
  });
});
