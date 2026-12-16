/**
 * Fuente única de la navegación lateral: secciones, rutas, etiquetas, iconos y permiso de UI requerido, además del título de documento por ruta.
 */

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

/**
 * Unión de las rutas principales navegables que se muestran en la barra lateral y el mapa de títulos.
 */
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

/**
 * Identificadores de los contadores (badges) que puede mostrar una entrada de navegación.
 */
export type NavBadge = "pendingReview" | "openReinspections";

/**
 * Definición de una entrada de navegación: ruta, etiqueta, icono Lucide, permiso de UI y badge opcional.
 */
export interface NavRoute {
  to: RoutePath;
  label: string;
  Icon: LucideIcon;
  permission: Permission;
  badge?: NavBadge;
}

/**
 * Agrupación de rutas de navegación bajo un nombre de sección.
 */
export interface NavSection {
  name: string;
  routes: readonly NavRoute[];
}

/**
 * Secciones y rutas de la barra lateral: Operación, Gestión e Inteligencia. Cada ruta declara el permiso de UI con el que se filtra en `NavListSection` y en `CommandPaletteItem`.
 */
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

/**
 * Devuelve el título legible de la página a partir del `pathname`.
 *
 * @param pathname - Ruta actual del router.
 * @returns Título específico para subrutas conocidas (`/plans/:id`, `/execution/reinspections`, `/sensors/*`, `/reports/*`) o el título base de la ruta; `"MantenIA"` si no coincide.
 */
export function getPageTitle(pathname: string): string {
  if (pathname.startsWith("/plans/")) return "Detalle del plan";
  if (pathname === "/execution/reinspections") return "Reinspecciones";
  if (pathname.startsWith("/sensors/")) return "Lecturas de sensores";
  if (pathname.startsWith("/reports/")) return "Reporte";
  return isRoutePath(pathname) ? PATH_TITLES[pathname] : "MantenIA";
}
