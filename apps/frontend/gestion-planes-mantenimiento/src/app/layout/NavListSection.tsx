import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useAuthorization } from "#/features/auth/presentation/hooks/useAuthorization";
import styles from "./AppShell.module.css";
import type { NavBadge, NavRoute } from "./navigation";

interface NavListSectionProps {
  name: string;
  routes: readonly NavRoute[];
  badgeCounts?: Partial<Record<NavBadge, number>>;
}

export function NavListSection({
  name,
  routes,
  badgeCounts,
}: NavListSectionProps) {
  const { hasPermission } = useAuthorization();
  const visibleRoutes = routes.filter((route) =>
    hasPermission(route.permission),
  );
  if (visibleRoutes.length === 0) return null;

  return (
    <div className={styles.navSection}>
      <p className={styles.navSectionLabel}>{name}</p>
      <ul className={styles.navList}>
        {visibleRoutes.map((route) => {
          const count = route.badge ? (badgeCounts?.[route.badge] ?? 0) : 0;
          return (
            <li key={route.to}>
              <Link
                to={route.to}
                className={styles.navLink}
                activeProps={{ className: styles.navLinkActive }}
                activeOptions={{ exact: true }}
              >
                <route.Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{route.label}</span>
                {route.badge && count > 0 ? (
                  <span
                    className={styles.navBadge}
                    aria-label={`${count} pendientes`}
                  >
                    {count}
                  </span>
                ) : null}
                <ChevronRight
                  size={14}
                  className={styles.navChevron}
                  aria-hidden="true"
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
