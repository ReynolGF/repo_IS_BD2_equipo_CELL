import {
  Activity,
  BarChart3,
  Boxes,
  ClipboardList,
  Clock,
  Factory,
  HardHat,
  LayoutDashboard,
  ListChecks,
  UserRound,
  Wrench,
} from "lucide-react";

import { useDashboardSummary } from "#/features/dashboard/presentation/hooks/useDashboardSummary";
import { NavListSection } from "../components/NavListSection";
import styles from "../styles/AppShell.module.css";

export const SideNavBar = () => {
  const summary = useDashboardSummary();
  const badgeCounts = {
    pendingReview: summary.data?.pendingReview ?? 0,
    openReinspections: summary.data?.openReinspections ?? 0,
  };

  return (
    <nav className={styles.nav}>
      <NavListSection
        name={"Operacion"}
        badgeCounts={badgeCounts}
        navRouteList={[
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
        ]}
      />
      <NavListSection
        name={"Gestion"}
        navRouteList={[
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
            Icon: HardHat,
            permission: "operators.view",
          },
          {
            to: "/shifts",
            label: "Turnos",
            Icon: Clock,
            permission: "shifts.view",
          },
        ]}
      />
      <NavListSection
        name={"Inteligencia"}
        navRouteList={[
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
        ]}
      />
    </nav>
  );
};
