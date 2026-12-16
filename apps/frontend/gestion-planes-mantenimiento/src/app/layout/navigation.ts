import {
  Activity,
  BarChart3,
  Boxes,
  CalendarClock,
  ClipboardList,
  Factory,
  LayoutDashboard,
  ListChecks,
  UserRound,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import type { Permission } from "#/shared/domain/auth/Permission";

export type RoutePath =
  | "/"
  | "/login"
  | "/plans"
  | "/tasks"
  | "/lines"
  | "/systems"
  | "/technicians"
  | "/operators"
  | "/shifts"
  | "/execution"
  | "/sensors"
  | "/reports";

export type NavBadge = "pendingReview" | "openReinspections";

export interface NavRoute {
  to: RoutePath;
  label: string;
  Icon: LucideIcon;
  permission: Permission;
  badge?: NavBadge;
}

export interface NavSection {
  name: string;
  routes: readonly NavRoute[];
}

export const NAV_SECTIONS: readonly NavSection[] = [
  {
    name: "Operación",
    routes: [
      {
        to: "/",
        label: "Panel",
        Icon: LayoutDashboard,
        permission: "dashboard.view",
      },
      {
        to: "/plans",
        label: "Planes",
        Icon: ClipboardList,
        permission: "plans.view",
        badge: "pendingReview",
      },
      {
        to: "/execution",
        label: "Ejecución",
        Icon: ListChecks,
        permission: "execution.view",
        badge: "openReinspections",
      },
    ],
  },
  {
    name: "Gestión",
    routes: [
      {
        to: "/tasks",
        label: "Tareas",
        Icon: Wrench,
        permission: "tasks.view",
      },
      {
        to: "/lines",
        label: "Líneas",
        Icon: Factory,
        permission: "lines.view",
      },
      {
        to: "/systems",
        label: "Sistemas",
        Icon: Boxes,
        permission: "systems.view",
      },
      {
        to: "/technicians",
        label: "Técnicos",
        Icon: UserRound,
        permission: "technicians.view",
      },
      {
        to: "/operators",
        label: "Operadores",
        Icon: UserRound,
        permission: "operators.view",
      },
      {
        to: "/shifts",
        label: "Turnos",
        Icon: CalendarClock,
        permission: "shifts.view",
      },
    ],
  },
  {
    name: "Inteligencia",
    routes: [
      {
        to: "/sensors",
        label: "Sensores",
        Icon: Activity,
        permission: "sensors.view",
      },
      {
        to: "/reports",
        label: "Reportes",
        Icon: BarChart3,
        permission: "reports.view",
      },
    ],
  },
];

const PATH_TITLES: Record<RoutePath, string> = {
  "/": "Panel de operación",
  "/login": "Iniciar sesión",
  "/plans": "Planes de mantenimiento",
  "/tasks": "Catálogo de tareas",
  "/lines": "Líneas de producción",
  "/systems": "Sistemas y equipos",
  "/technicians": "Técnicos",
  "/operators": "Operarios",
  "/shifts": "Turnos",
  "/execution": "Ejecución operativa",
  "/sensors": "Sensores y estado",
  "/reports": "Reportes",
};

function isRoutePath(pathname: string): pathname is RoutePath {
  return pathname in PATH_TITLES;
}

export function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/plans/")) return "Detalle del plan";
  if (pathname === "/execution/reinspections") return "Reinspecciones";
  if (pathname.startsWith("/sensors/")) return "Lecturas de sensores";
  if (pathname.startsWith("/reports/")) return "Reporte";
  return isRoutePath(pathname) ? PATH_TITLES[pathname] : "MantenIA";
}
