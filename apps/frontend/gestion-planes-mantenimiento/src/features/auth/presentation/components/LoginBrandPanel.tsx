/**
 * Panel izquierdo de marca de la pantalla de inicio de sesión con mensajes y métricas estáticas de demostración.
 */

import { ClipboardCheck, Sparkles, Zap } from "lucide-react";
import { BrandMark } from "#/shared/components/BrandMark";
import styles from "../styles/auth.module.css";

const FEATURES = [
  {
    icon: <Sparkles size={15} aria-hidden="true" />,
    text: "Generación automática de planes con parámetros persistidos y trazables",
  },
  {
    icon: <ClipboardCheck size={15} aria-hidden="true" />,
    text: "Revisión, aprobación y asignación sin duplicar responsabilidades",
  },
  {
    icon: <Zap size={15} aria-hidden="true" />,
    text: "Estado operativo y lecturas de sensores disponibles para decidir a tiempo",
  },
];

const METRICS = [
  { value: "6", label: "Reportes operativos" },
  { value: "4", label: "Líneas monitoreadas" },
  { value: "24/7", label: "Estado de equipos" },
];

/** Panel de marca de la pantalla de inicio de sesión. */
export function LoginBrandPanel() {
  return (
    <section className={styles.brandPanel} aria-labelledby="login-brand-title">
      <div className={styles.brandTop}>
        <BrandMark />
        <span className={styles.panelTag}>
          <span aria-hidden="true">?</span> Planta Sur · Demo
        </span>
      </div>

      <div className={styles.panelCopy}>
        <h2 id="login-brand-title">
          Planes que se generan solos.
          <br />
          Operación que <span>no se detiene</span>.
        </h2>
        <p>
          Un solo lugar para tareas, planes, ejecución, sensores y reportes.
          Decisiones trazables desde la primera inspección hasta el cierre del
          turno.
        </p>
        <ul className={styles.panelFeatures}>
          {FEATURES.map((feature) => (
            <li className={styles.panelFeature} key={feature.text}>
              <span className={styles.featureIcon}>{feature.icon}</span>
              {feature.text}
            </li>
          ))}
        </ul>
      </div>

      <div className={styles.panelFooter}>
        <div className={styles.panelMetrics}>
          {METRICS.map((metric) => (
            <div className={styles.panelMetric} key={metric.label}>
              <strong>{metric.value}</strong>
              <span>{metric.label}</span>
            </div>
          ))}
        </div>
        <p className={styles.panelSignature}>
          <strong>Proyecto academico de Ingenieria de Software 2026</strong>
          Equipo Cell 5to semestre de Ciencias de la Computacion en la
          Universidad de La Habana
        </p>
      </div>
    </section>
  );
}
