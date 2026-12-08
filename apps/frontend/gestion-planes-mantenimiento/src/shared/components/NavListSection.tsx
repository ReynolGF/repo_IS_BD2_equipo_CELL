import { ChevronRight, type LucideIcon } from "lucide-react";
import type { RoutePath } from "../types/RoutePath";
import { Link } from "@tanstack/react-router";
import { useAuthorization, type Permission } from "#/features/auth";
import styles from "../styles/AppShell.module.css";

interface NavRoute {
  to: RoutePath;
  label: string;
  Icon: LucideIcon;
  permission: Permission;
}

export const NavListSection = ({
  name,
  navRouteList,
}: {
  name: string;
  navRouteList: NavRoute[];
}) => {
  const { hasPermission } = useAuthorization();
  return (
    <div className={styles.navSection}>
      <p className={styles.navSectionLabel}>{name}</p>
      <ul className={styles.navList}>
        {navRouteList.map((item) => {
          if (hasPermission(item.permission))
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
