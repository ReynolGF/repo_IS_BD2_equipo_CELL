import { Inbox } from "lucide-react";
import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>
        {icon ?? <Inbox size={22} aria-hidden="true" />}
      </div>
      <p className={styles.emptyTitle}>{title}</p>
      {description ? <p className={styles.emptyText}>{description}</p> : null}
      {action}
    </div>
  );
}
