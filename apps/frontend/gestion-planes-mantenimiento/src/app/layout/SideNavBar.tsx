/**
 * Barra de navegación lateral que renderiza `NAV_SECTIONS` y alimenta los badges con el resumen del panel.
 */

import {
  useDashboardSummary,
} from "#/features/dashboard/presentation/hooks/useDashboardSummary";
import styles from "./AppShell.module.css";
import { NavListSection } from "./NavListSection";
import { NAV_SECTIONS } from "./navigation";

/**
 * Navegación principal de la aplicación.
 *
 * @returns Un `<nav>` con las secciones de `NAV_SECTIONS`. Consulta `useDashboardSummary` para obtener `pendingReview` y `openReinspections` como contadores.
 */
export function SideNavBar() {
  const summary = useDashboardSummary();
  const badgeCounts = {
    pendingReview: summary.data?.pendingReview ?? 0,
    openReinspections: summary.data?.openReinspections ?? 0,
  };

  return (
    <nav className={styles.nav}>
      {NAV_SECTIONS.map((section) => (
        <NavListSection
          key={section.name}
          name={section.name}
          routes={section.routes}
          badgeCounts={badgeCounts}
        />
      ))}
    </nav>
  );
}
