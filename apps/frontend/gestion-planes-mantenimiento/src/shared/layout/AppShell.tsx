import { Link, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  BarChart3,
  Boxes,
  ChevronRight,
  ClipboardList,
  Clock,
  Factory,
  HardHat,
  LayoutDashboard,
  ListChecks,
  Menu,
  PanelLeftClose,
  Search,
  UserRound,
  Wrench,
} from "lucide-react";
import { useEffect } from "react";
import type { PropsWithChildren } from "react";
import { BrandMark } from "#/shared/components/BrandMark";
import { useUIStore } from "#/app/ui-store";
import { NotificationsMenu } from "./NotificationsMenu";
import styles from "../styles/AppShell.module.css";
import { NavListItem } from "../components/NavListItem";
import { CommandPalette } from "./CommandPalette";
import type { RoutePath } from "../types/RoutePath";

export const AppShell = ({ children }: PropsWithChildren) => {
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const setCommandOpen = useUIStore((state) => state.setCommandOpen);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const getPathTitle = (pathname: RoutePath): string => {
    const pathTitles: Record<RoutePath, string> = {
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
    if (pathname.startsWith("/plans/")) return "Detalle del plan";
    if (pathname.startsWith("/reports/")) return "Reporte";
    return pathTitles[pathname] ?? "MantenIA";
  };

  useEffect(() => {
    setSidebarOpen(false);
    document.title = `${getPathTitle(pathname as RoutePath)} · MantenIA`;
  }, [pathname, setSidebarOpen]);

  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT" ||
        target?.isContentEditable;
      if (event.key === "/" && !isTyping && !event.metaKey && !event.ctrlKey) {
        event.preventDefault();
        setCommandOpen(true);
      }
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [setCommandOpen]);

  return (
    <div className={styles.shell} data-app-shell>
      {sidebarOpen ? (
        <button
          type="button"
          className={styles.overlay}
          aria-label="Cerrar menú de navegación"
          onClick={() => setSidebarOpen(false)}
          data-print-hide
        />
      ) : null}
      <aside
        id="app-sidebar"
        className={[
          styles.sidebar,
          sidebarOpen ? styles.sidebarOpen : undefined,
        ]
          .filter(Boolean)
          .join(" ")}
        aria-label="Navegación principal"
        data-print-hide
      >
        <div className={styles.brandRow}>
          <Link to="/" aria-label="MantenIA, ir al panel">
            <BrandMark />
          </Link>
          <button
            type="button"
            className={styles.closeSidebar}
            onClick={() => setSidebarOpen(false)}
            aria-label="Cerrar menú"
          >
            <PanelLeftClose size={18} aria-hidden="true" />
          </button>
        </div>
        <div className={styles.plantCard}>
          <span className={styles.plantOrb} aria-hidden="true" />
          <div>
            <span className={styles.plantLabel}>Planta Sur</span>
            <span className={styles.plantStatus}>
              <span className={styles.liveDot} aria-hidden="true" />
              Operación conectada
            </span>
          </div>
          <span className={styles.plantBadge}>Demo</span>
        </div>
        <nav className={styles.nav}>
          <div className={styles.navSection}>
            <p className={styles.navSectionLabel}>Operacion</p>
            <ul className={styles.navList}>
              <NavListItem to="/" label="Panel" Icon={LayoutDashboard} />
              <NavListItem to="/plans" label="Planes" Icon={ClipboardList} />
              <NavListItem
                to="/execution"
                label="Ejecución"
                Icon={ListChecks}
              />
            </ul>
          </div>
          <div className={styles.navSection}>
            <p className={styles.navSectionLabel}>Gestion</p>
            <ul className={styles.navList}>
              <NavListItem to="/tasks" label="Tareas" Icon={Wrench} />
              <NavListItem to="/lines" label="Líneas" Icon={Factory} />
              <NavListItem to="/systems" label="Sistemas" Icon={Boxes} />
              <NavListItem
                to="/technicians"
                label="Técnicos"
                Icon={UserRound}
              />
              <NavListItem to="/operators" label="Operadores" Icon={HardHat} />
              <NavListItem to="/shifts" label="Turnos" Icon={Clock} />
            </ul>
          </div>
          <div className={styles.navSection}>
            <p className={styles.navSectionLabel}>Inteligencia</p>
            <ul className={styles.navList}>
              <NavListItem to="/sensors" label="Sensores" Icon={Activity} />
              <NavListItem to="/reports" label="Reportes" Icon={BarChart3} />
            </ul>
          </div>
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.shiftCard}>
            <span className={styles.shiftIcon}>
              <Activity size={16} aria-hidden="true" />
            </span>
            <div>
              <strong>Centro de mantenimiento</strong>
              <span>Estado actualizado cada 30 s</span>
            </div>
          </div>
        </div>
      </aside>
      <div className={styles.mainColumn}>
        <header className={styles.topbar} data-print-hide>
          <div className={styles.topbarLeft}>
            <button
              type="button"
              className={styles.menuButton}
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú de navegación"
              aria-controls="app-sidebar"
              aria-expanded={sidebarOpen}
            >
              <Menu size={20} aria-hidden="true" />
            </button>
            <div className={styles.breadcrumb}>
              <span>Planta Sur</span>
              <ChevronRight size={13} aria-hidden="true" />
              <strong>{getPathTitle(pathname as RoutePath)}</strong>
            </div>
          </div>

          <div className={styles.topbarActions}>
            <button
              type="button"
              className={styles.searchTrigger}
              onClick={() => setCommandOpen(true)}
              aria-label="Buscar en la aplicación"
            >
              <Search size={16} aria-hidden="true" />
              <span>Buscar</span>
              <kbd>/</kbd>
            </button>
            <span className={styles.today}>
              {new Intl.DateTimeFormat("es-CO", {
                weekday: "short",
                day: "2-digit",
                month: "short",
              }).format(new Date())}
            </span>
            <NotificationsMenu />
          </div>
        </header>

        <main id="main-content" className={styles.main} tabIndex={-1}>
          {children}
        </main>
        <CommandPalette />
      </div>
    </div>
  );
};
