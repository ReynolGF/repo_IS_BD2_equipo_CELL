import type { ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

export type BadgeTone =
  "neutral" | "info" | "success" | "warning" | "danger" | "primary" | "accent";

const toneClass: Record<BadgeTone, string> = {
  neutral: styles["tone-neutral"],
  info: styles["tone-info"],
  success: styles["tone-success"],
  warning: styles["tone-warning"],
  danger: styles["tone-danger"],
  primary: styles["tone-primary"],
  accent: styles["tone-accent"],
};

interface BadgeProps {
  children: ReactNode;
  tone?: BadgeTone;
  dot?: boolean;
  className?: string;
}

export function Badge({
  children,
  tone = "neutral",
  dot,
  className,
}: BadgeProps) {
  return (
    <span
      className={[styles.badge, toneClass[tone], className]
        .filter(Boolean)
        .join(" ")}
    >
      {dot ? <span className={styles.badgeDot} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}
