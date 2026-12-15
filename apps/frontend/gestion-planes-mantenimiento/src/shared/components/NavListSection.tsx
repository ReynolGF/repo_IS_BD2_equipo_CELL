import { ChevronRight, type LucideIcon } from "lucide-react";
import type { RoutePath } from "../types/RoutePath";
import { Link } from "@tanstack/react-router";
import { useAuthorization, type Permission } from "#/features/auth";
import styles from "../styles/AppShell.module.css";

export type NavBadge = "pendingReview" | "openReinspections";

interface NavRoute {
  to: RoutePath;
  label: string;
  Icon: LucideIcon;
  permission: Permission;
  badge?: NavBadge;
}

export const NavListSection = ({
  name,
  navRouteList,
  badgeCounts,
}: {
  name: string;
  navRouteList: NavRoute[];
  badgeCounts?: Partial<Record<NavBadge, number>>;
}) => {
  const { hasPermission } = useAuthorization();
  return (
    <div className={styles.navSection}>
      <p className={styles.navSectionLabel}>{name}</p>
      <ul className={styles.navList}>
        {navRouteList.map((item) => {
          if (!hasPermission(item.permission)) return null;
          const count = item.badge ? (badgeCounts?.[item.badge] ?? 0) : 0;
          return (
            <li key={item.to}>
              <Link
                to={item.to}
                className={styles.navLink}
                activeProps={{ className: styles.navLinkActive }}
                activeOptions={{ exact: true }}
              >
                <item.Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                <span>{item.label}</span>
                {item.badge && count > 0 ? (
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
};
