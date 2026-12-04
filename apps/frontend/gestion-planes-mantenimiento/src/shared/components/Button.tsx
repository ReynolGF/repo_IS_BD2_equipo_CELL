import type { ButtonHTMLAttributes, ReactNode } from "react";
import styles from "#/shared/styles/components.module.css";

type ButtonVariant =
  "primary" | "secondary" | "ghost" | "subtle" | "danger" | "success";

type ButtonSize = "small" | "medium" | "large";

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  iconOnly?: boolean;
  fullWidth?: boolean;
  icon?: ReactNode;
}

const variantClass: Record<ButtonVariant, string> = {
  primary: styles.primary,
  secondary: styles.secondary,
  ghost: styles.ghost,
  subtle: styles.subtle,
  danger: styles.danger,
  success: styles.success,
};

const sizeClass: Record<ButtonSize, string | undefined> = {
  small: styles.small,
  medium: undefined,
  large: styles.large,
};

export function Button({
  variant = "primary",
  size = "medium",
  iconOnly = false,
  fullWidth = false,
  icon,
  className,
  children,
  type = "button",
  ...props
}: ButtonProps) {
  const classes = [
    styles.button,
    variantClass[variant],
    sizeClass[size],
    iconOnly ? styles.iconOnly : undefined,
    fullWidth ? styles.fullWidth : undefined,
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <button type={type} className={classes} {...props}>
      {icon}
      {children}
    </button>
  );
}
