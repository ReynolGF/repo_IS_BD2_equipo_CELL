import { Link } from "@tanstack/react-router";
import { ChevronRight, type LucideIcon } from "lucide-react";
import styles from "../styles/AppShell.module.css";
import type { RoutePath } from "../types/RoutePath";

interface NavListItemProps {
  to: RoutePath;
  label: string;
  Icon: LucideIcon;
}

export const NavListItem = ({ to, label, Icon }: NavListItemProps) => {
  return (
    <li>
      <Link
        to={to}
        className={styles.navLink}
        activeProps={{ className: styles.navLinkActive }}
        activeOptions={{ exact: true }}
      >
        <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
        <span>{label}</span>
        <ChevronRight
          size={14}
          className={styles.navChevron}
          aria-hidden="true"
        />
      </Link>
    </li>
  );
};
