/**
 * Plantilla de página completa para estados de error y 404, con marca, código, diagnóstico y acciones.
 */

import { Link } from "@tanstack/react-router";
import { Activity, MapPin } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { BrandMark } from "./BrandMark";
import styles from "../styles/StatusPage.module.css";

interface StatusPageProps {
  code: string;
  codeCaption: string;
  badge: string;
  title: string;
  description: string;
  documentTitle: string;
  path?: string;
  supportRef?: string;
  diagnosticTitle: string;
  diagnosticStatus: string;
  diagnosticAction: string;
  icon: LucideIcon;
  actions: ReactNode;
  variant?: "not-found" | "error";
  compactCode?: boolean;
}

/**
 * Página de estado.
 *
 * @param props - `code`, `codeCaption`, `badge`, `title`, `description`, `documentTitle`, `path`, `supportRef`, textos de diagnóstico, `icon`, `actions`, `variant` y `compactCode`.
 * @returns La página con `<title>` propio y el panel de diagnóstico.
 */
export function StatusPage({
  code,
  codeCaption,
  badge,
  title,
  description,
  documentTitle,
  path,
  supportRef,
  diagnosticTitle,
  diagnosticStatus,
  diagnosticAction,
  icon: Icon,
  actions,
  variant = "not-found",
  compactCode = false,
}: StatusPageProps) {
  return (
    <>
      <title>
        {documentTitle ??
          (variant === "error"
            ? "Error inesperado · MantenIA"
            : "404 · MantenIA")}
      </title>
      <main className={styles.page}>
        <div className={styles.blueprint} aria-hidden="true" />

        <header className={styles.topbar}>
          <Link to="/" className={styles.brandLink}>
            <BrandMark />
          </Link>
          <span className={styles.environment}>
            <span className={styles.environmentDot} aria-hidden="true" />
            Planta Sur · Operación
          </span>
        </header>

        <section
          className={styles.panel}
          data-variant={variant}
          aria-labelledby="status-page-title"
        >
          <div className={styles.content}>
            <span className={styles.badge}>
              <Icon size={14} aria-hidden="true" />
              {badge}
            </span>

            <div className={styles.codeRow}>
              <span
                className={[
                  styles.code,
                  compactCode ? styles.codeCompact : undefined,
                ]
                  .filter(Boolean)
                  .join(" ")}
              >
                {code}
              </span>
              <span className={styles.codeCaption}>{codeCaption}</span>
            </div>

            <h1 id="status-page-title">{title}</h1>
            <p className={styles.description}>{description}</p>

            {path ? (
              <div className={styles.pathChip}>
                <MapPin size={14} aria-hidden="true" />
                <span>Ruta solicitada</span>
                <code>{path}</code>
              </div>
            ) : null}

            <div className={styles.actions}>{actions}</div>

            {supportRef ? (
              <p className={styles.supportRef}>
                Referencia de soporte <code>{supportRef}</code>
              </p>
            ) : (
              <p className={styles.supportRef}>
                Ruta verificada por el sistema · Puedes continuar desde el panel
                principal.
              </p>
            )}
          </div>

          <div className={styles.visual} aria-hidden="true">
            <div className={styles.visualTop}>
              <span>UI / route check</span>
              <span className={styles.visualCode}>{code}</span>
            </div>

            <div className={styles.radar}>
              <span className={styles.radarSweep} />
              <span className={styles.radarCore}>
                <Icon size={30} strokeWidth={1.8} />
              </span>
            </div>

            <div className={styles.diagnostic}>
              <div className={styles.diagnosticHeader}>
                <Activity size={13} />
                Diagnóstico de interfaz
                <span className={styles.diagnosticDot} />
              </div>
              <strong>{diagnosticTitle}</strong>
              <dl>
                <div>
                  <dt>Estado</dt>
                  <dd>{diagnosticStatus}</dd>
                </div>
                <div>
                  <dt>Acción</dt>
                  <dd>{diagnosticAction}</dd>
                </div>
              </dl>
            </div>
          </div>
        </section>

        <footer className={styles.footer}>
          <span>MantenIA · Gestión de mantenimiento industrial</span>
          <span>Entorno de demostración · Planta Sur</span>
        </footer>
      </main>
    </>
  );
}
