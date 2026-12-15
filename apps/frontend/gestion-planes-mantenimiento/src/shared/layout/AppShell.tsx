import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  Search,
} from "lucide-react";
import { useEffect } from "react";
import type { PropsWithChildren } from "react";
import { BrandMark } from "#/shared/components/BrandMark";
import { NotificationsMenu } from "./NotificationsMenu";

import { CommandPalette } from "./CommandPalette";
import type { RoutePath } from "../types/RoutePath";
import { Avatar } from "../components/Avatar";
import { useAuthorization, useLogout, useSessionStore } from "#/features/auth";
import { SessionUnavailableState } from "#/features/auth/presentation/components/SessionUnavailableState";
import { clearPrivateState } from "#/features/auth/presentation/utils/clearPrivateState";
import { ROLES } from "#/features/auth/domain/models/Role";
import { useToastStore } from "#/app/ToastStore";
import { useUIStore } from "#/app/UiStore";
import styles from "../styles/AppShell.module.css";
import { SideNavBar } from "./SideNavBar";

export const AppShell = ({ children }: PropsWithChildren) => {
  const { user } = useAuthorization();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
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
    if (pathname.startsWith("/sensors/")) return "Lecturas de sensores";
    if (pathname.startsWith("/reports/")) return "Reporte";
    return pathTitles[pathname] ?? "MantenIA";
  };
  const { logout, isPending: isLoggingOut } = useLogout();
  const handleLogout = () => {
    void logout();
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

  useEffect(() => {
    if (!user) return;
    const checkExpiry = () => {
      const session = useSessionStore.getState().session;

      if (!session) return;

      if (new Date(session.expiresAt).getTime() <= Date.now()) {
        clearPrivateState();

        pushToast({
          tone: "info",
          title: "Sesión finalizada",
          description: "La sesión de demostración expiró. Vuelve a ingresar.",
        });
        void navigate({ to: "/login" });
      }
    };
    const interval = window.setInterval(checkExpiry, 60_000);
    checkExpiry();
    return () => window.clearInterval(interval);
  }, [user, navigate, pushToast]);

  useEffect(() => {
    const handleSessionExpired = () => {
      clearPrivateState();
      pushToast({
        tone: "info",
        title: "Sesión finalizada",
        description: "El token dejó de ser válido. Vuelve a ingresar.",
      });
      void navigate({ to: "/login" });
    };
    window.addEventListener("mantenia:session-expired", handleSessionExpired);
    return () =>
      window.removeEventListener(
        "mantenia:session-expired",
        handleSessionExpired,
      );
  }, [navigate, pushToast]);

  if (!user) return <SessionUnavailableState />;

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
        <SideNavBar />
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
          <div className={styles.userCard}>
            <Avatar name={user.name} />
            <div className={styles.userMeta}>
              <strong>{user.name}</strong>
              <span>{ROLES[user.role]}</span>
            </div>
            <button
              type="button"
              className={styles.logoutButton}
              onClick={handleLogout}
              disabled={isLoggingOut}
              aria-label="Cerrar sesión"
              title="Cerrar sesión"
            >
              <LogOut size={16} aria-hidden="true" />
            </button>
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
            <div className={styles.topbarUser}>
              <Avatar name={user.name} soft />
              <div>
                <strong>{user.name.split(" ")[0]}</strong>
                <span>{ROLES[user.role]}</span>
              </div>
            </div>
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
