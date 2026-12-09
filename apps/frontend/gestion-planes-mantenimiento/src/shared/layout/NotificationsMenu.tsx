import { Bell, ChevronRight, Link, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import styles from "../styles/AppShell.module.css";

export const NotificationsMenu = () => {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointer = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", handlePointer);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handlePointer);
      document.removeEventListener("keydown", handleKey);
    };
  }, [open]);

  return (
    <div className={styles.notifications} ref={containerRef}>
      <button
        type="button"
        className={styles.iconButton}
        aria-expanded={open}
        aria-haspopup="true"
        onClick={() => setOpen((value) => !value)}
      >
        <Bell size={18} aria-hidden="true" />
      </button>

      {open ? (
        <div
          className={styles.notificationPanel}
          role="dialog"
          aria-label="Notificaciones"
        >
          <div className={styles.notificationFooter}>
            <Link to="/reports" onClick={() => setOpen(false)}>
              Ver reportes <ChevronRight size={13} aria-hidden="true" />
            </Link>
            <button type="button" onClick={() => setOpen(false)}>
              <X size={13} aria-hidden="true" /> Cerrar
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
};
