/**
 * Estructura visual de la aplicación autenticada: barra lateral de navegación, cabecera con búsqueda, notificaciones y usuario, contenedor principal y paleta de comandos.
 */

import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  Activity,
  ChevronRight,
  LogOut,
  Menu,
  PanelLeftClose,
  Search,
} from "lucide-react";
import { useEffect, useState } from "react";
import type { PropsWithChildren } from "react";
import { BrandMark } from "#/shared/components/BrandMark";
import { Avatar } from "#/shared/components/Avatar";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import { useLogout } from "#/features/auth/presentation/hooks/useLogout";
import {
  SessionUnavailableState,
} from "#/features/auth/presentation/components/SessionUnavailableState";
import {
  clearPrivateState,
} from "#/features/auth/presentation/utils/clearPrivateState";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { ROLES } from "#/shared/domain/auth/Role";
import { useToastStore } from "../state/toastStore";
import { useUIStore } from "../state/uiStore";
import styles from "./AppShell.module.css";
import { CommandPalette } from "./CommandPalette";
import { getPageTitle } from "./navigation";
import { NotificationsMenu } from "./NotificationsMenu";
import { SideNavBar } from "./SideNavBar";

const todayFormatter = new Intl.DateTimeFormat("es-CO", {
  weekday: "short",
  day: "2-digit",
  month: "short",
});

/**
 * Contenedor (shell) de todas las vistas autenticadas.
 *
 * Responsabilidades: renderizar la navegación lateral (`SideNavBar`), la cabecera, el usuario y el cierre de sesión (`useLogout`), y el `<main>` donde se monta el `Outlet` de rutas. Efectos secundarios: actualiza `document.title` con el título de la ruta, cierra el sidebar al navegar, registra el atajo de teclado `/` para abrir `CommandPalette`, comprueba cada 60 s la expiración de la sesión y escucha el evento global `mantenia:session-expired` (emitido por `HttpClient` ante un 401) para limpiar el estado privado y redirigir a `/login`. Si no hay usuario muestra `SessionUnavailableState`.
 */
export function AppShell({ children }: PropsWithChildren) {
  const { user } = useAuthorization();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);
  const sidebarOpen = useUIStore((state) => state.sidebarOpen);
  const setSidebarOpen = useUIStore((state) => state.setSidebarOpen);
  const setCommandOpen = useUIStore((state) => state.setCommandOpen);
  const pathname = useRouterState({
    select: (state) => state.location.pathname,
  });
  const [todayLabel] = useState(() => todayFormatter.format(new Date()));
  const pageTitle = getPageTitle(pathname);
  const { logout, isPending: isLoggingOut } = useLogout();

  useEffect(() => {
    setSidebarOpen(false);
    document.title = `${pageTitle} · MantenIA`;
  }, [pathname, pageTitle, setSidebarOpen]);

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
        />
      ) : null}
      <aside
        id="app-sidebar"
        className={[styles.sidebar, sidebarOpen ? styles.sidebarOpen : undefined]
          .filter(Boolean)
          .join(" ")}
        aria-label="Navegación principal"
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
              onClick={() => void logout()}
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
        <header className={styles.topbar}>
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
              <strong>{pageTitle}</strong>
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
            <span className={styles.today}>{todayLabel}</span>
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
}
