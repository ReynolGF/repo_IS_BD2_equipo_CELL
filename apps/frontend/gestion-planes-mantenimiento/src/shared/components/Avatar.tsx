import styles from "#/shared/styles/components.module.css";
import { initials } from "#/shared/utils/initials";

interface AvatarProps {
  name: string;
  soft?: boolean;
  size?: number;
}

export function Avatar({ name, soft = false, size }: AvatarProps) {
  return (
    <span
      className={[styles.avatar, soft ? styles.avatarSoft : undefined]
        .filter(Boolean)
        .join(" ")}
      style={size ? { width: size, height: size } : undefined}
      aria-hidden="true"
    >
      {initials(name)}
    </span>
  );
}
