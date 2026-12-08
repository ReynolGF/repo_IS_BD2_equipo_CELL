import { useNavigate } from "@tanstack/react-router";
import {
  ArrowRight,
  ClipboardCheck,
  Eye,
  EyeOff,
  HardHat,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Sparkles,
  Wrench,
  Zap,
} from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";

import { BrandMark } from "#/shared/components/BrandMark";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { useLogin } from "../hooks/useLogin";
import styles from "../styles/auth.module.css";
import { useToastStore } from "#/app/ToastStore";

interface DemoAccount {
  label: string;
  email: string;
  description: string;
  icon: LucideIcon;
}

const demoAccounts: DemoAccount[] = [
  {
    label: "Administrador",
    email: "admin@plantasur.demo",
    description: "Gestión y asignación",
    icon: ShieldCheck,
  },
  {
    label: "Jefe de planta",
    email: "jefe@plantasur.demo",
    description: "Revisión y aprobación",
    icon: ClipboardCheck,
  },
  {
    label: "Técnico",
    email: "tecnico@plantasur.demo",
    description: "Tareas y generación",
    icon: Wrench,
  },
  {
    label: "Operario",
    email: "operario@plantasur.demo",
    description: "Ejecución de planes",
    icon: HardHat,
  },
];

export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const login = useLogin();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    try {
      await login.mutateAsync({ email, password });
      pushToast({
        tone: "success",
        title: "Sesión iniciada",
        description: "Bienvenido al centro de mantenimiento de Planta Sur.",
      });
      await navigate({ to: "/" });
    } catch {
      // El error tipado se muestra en el formulario; no se registra información sensible.
    }
  };

  const selectDemoAccount = (account: DemoAccount) => {
    setEmail(account.email);
    setPassword("demo123");
    login.reset();
  };

  return (
    <main className={styles.page}>
      <section
        className={styles.brandPanel}
        aria-labelledby="login-brand-title"
      >
        <div className={styles.brandTop}>
          <BrandMark />
          <span className={styles.panelTag}>
            <span aria-hidden="true">●</span> Planta Sur · Demo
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
            <li className={styles.panelFeature}>
              <span className={styles.featureIcon}>
                <Sparkles size={15} aria-hidden="true" />
              </span>
              Generación automática de planes con parámetros persistidos y
              trazables
            </li>
            <li className={styles.panelFeature}>
              <span className={styles.featureIcon}>
                <ClipboardCheck size={15} aria-hidden="true" />
              </span>
              Revisión, aprobación y asignación sin duplicar responsabilidades
            </li>
            <li className={styles.panelFeature}>
              <span className={styles.featureIcon}>
                <Zap size={15} aria-hidden="true" />
              </span>
              Estado operativo y lecturas de sensores disponibles para decidir a
              tiempo
            </li>
          </ul>
        </div>

        <div className={styles.panelFooter}>
          <div className={styles.panelMetrics}>
            <div className={styles.panelMetric}>
              <strong>6</strong>
              <span>Reportes operativos</span>
            </div>
            <div className={styles.panelMetric}>
              <strong>4</strong>
              <span>Líneas monitoreadas</span>
            </div>
            <div className={styles.panelMetric}>
              <strong>24/7</strong>
              <span>Estado de equipos</span>
            </div>
          </div>
          <p className={styles.panelSignature}>
            <strong>Proyecto academico de Ingenieria de Software 2026</strong>
            Equipo Cell 5to semestre de Ciencias de la Computacion en la
            Universidad de La Habana
          </p>
        </div>
      </section>

      <section className={styles.formPanel} aria-labelledby="login-title">
        <div className={styles.formCard}>
          <header className={styles.formHeading}>
            <span
              style={{
                color: "var(--primary)",
                fontSize: "0.68rem",
                fontWeight: 700,
                letterSpacing: "0.13em",
                textTransform: "uppercase",
              }}
            >
              Acceso seguro
            </span>
            <h1 id="login-title">Bienvenido de nuevo</h1>
            <p>Ingresa con una cuenta autorizada para continuar.</p>
          </header>

          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="login-email" className="sr-only">
                Correo electrónico
              </label>
              <div className={styles.inputWrap}>
                <Mail
                  size={16}
                  className={styles.inputIcon}
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  className={styles.input}
                  type="email"
                  name="email"
                  autoComplete="username"
                  placeholder="correo@plantasur.demo"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                  aria-invalid={Boolean(login.error)}
                />
              </div>
            </div>

            <div className="field">
              <label htmlFor="login-password" className="sr-only">
                Contraseña
              </label>
              <div className={styles.inputWrap}>
                <LockKeyhole
                  size={16}
                  className={styles.inputIcon}
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  className={styles.input}
                  type={showPassword ? "text" : "password"}
                  name="password"
                  autoComplete="current-password"
                  placeholder="Contraseña"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  required
                  aria-invalid={Boolean(login.error)}
                />
                <button
                  type="button"
                  className={styles.revealButton}
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={
                    showPassword ? "Ocultar contraseña" : "Mostrar contraseña"
                  }
                  aria-pressed={showPassword}
                >
                  {showPassword ? (
                    <EyeOff size={16} aria-hidden="true" />
                  ) : (
                    <Eye size={16} aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            <div className={styles.formMeta}>
              <span>Sesión JWT · acceso 15 min</span>
              <span>Renovación automática</span>
            </div>

            {login.error ? (
              <div className={styles.formError} role="alert">
                <LockKeyhole size={14} aria-hidden="true" />
                <span>{getErrorMessage(login.error)}</span>
              </div>
            ) : null}

            <button
              type="submit"
              className={styles.submit}
              disabled={login.isPending}
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 8,
                border: "none",
                background: "var(--primary)",
                color: "var(--text-on-primary)",
                fontWeight: 650,
                cursor: login.isPending ? "wait" : "pointer",
                boxShadow: "var(--shadow-primary)",
              }}
            >
              {login.isPending ? (
                <Loader2 size={18} className="spin" aria-hidden="true" />
              ) : null}
              {login.isPending ? "Verificando…" : "Iniciar sesión"}
              {login.isPending ? null : (
                <ArrowRight size={17} aria-hidden="true" />
              )}
            </button>

            <div className={styles.divider}>Cuentas de demostración</div>

            <p className={styles.demoTitle}>
              Selecciona un perfil para autocompletar
            </p>
            <div className={styles.demoGrid}>
              {demoAccounts.map((account) => {
                const Icon = account.icon;
                return (
                  <button
                    key={account.email}
                    type="button"
                    className={styles.demoAccount}
                    onClick={() => selectDemoAccount(account)}
                  >
                    <span className={styles.demoIcon}>
                      <Icon size={15} aria-hidden="true" />
                    </span>
                    <span className={styles.demoText}>
                      <strong>{account.label}</strong>
                      <span>{account.description}</span>
                    </span>
                  </button>
                );
              })}
            </div>
            <p className={styles.demoHint}>
              Contraseña común: <code>demo123</code>
            </p>
          </form>

          <p className={styles.legal}>
            Autenticación JWT con refresh rotativo. Los tokens se guardan sólo
            en esta pestaña y se eliminan al cerrar sesión; las credenciales
            nunca se persisten en el cliente.
          </p>
        </div>
      </section>
    </main>
  );
}
