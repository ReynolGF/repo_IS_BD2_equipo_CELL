/**
 * Página pública `/login`: formulario de correo/contraseña con validación Zod, cuentas de demostración que autocompletan credenciales y mensajes de error.
 */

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
  Wrench,
} from "lucide-react";
import { useState } from "react";
import type { FormEvent } from "react";
import type { LucideIcon } from "lucide-react";
import { useToastStore } from "#/app/state/toastStore";
import { getErrorMessage } from "#/shared/utils/getErrorMessage";
import { validateForm } from "#/shared/validations/validateSchema";
import { loginRequestSchema } from "../../application/dto/LoginRequestDto";
import { LoginBrandPanel } from "../components/LoginBrandPanel";
import { useLogin } from "../hooks/useLogin";
import styles from "../styles/auth.module.css";

interface DemoAccount {
  label: string;
  email: string;
  description: string;
  icon: LucideIcon;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    label: "Administrador",
    email: "admin@demo.cell",
    description: "Gestión y asignación",
    icon: ShieldCheck,
  },
  {
    label: "Jefe de planta",
    email: "jefe@demo.cell",
    description: "Revisión y aprobación",
    icon: ClipboardCheck,
  },
  {
    label: "Técnico",
    email: "tecnico1@demo.cell",
    description: "Tareas y generación",
    icon: Wrench,
  },
  {
    label: "Operario",
    email: "operario1@demo.cell",
    description: "Ejecución de planes",
    icon: HardHat,
  },
];

const DEMO_PASSWORD = "demo-clave-1";

/**
 * Pantalla de inicio de sesión.
 *
 * @returns Formulario accesible con validación (`loginRequestSchema` + `validateForm`), alternancia de visibilidad de contraseña y botones de cuenta demo. Al enviar usa `useLogin`; al tener éxito muestra toast y navega a `/`. No persiste credenciales en el cliente.
 */
export function LoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const login = useLogin();
  const navigate = useNavigate();
  const pushToast = useToastStore((state) => state.push);

  const clearFieldError = (field: "email" | "password") => {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const validation = validateForm(loginRequestSchema, { email, password });
    if (!validation.success) {
      setFieldErrors(validation.errors);
      return;
    }
    setFieldErrors({});
    try {
      await login.mutateAsync(validation.data);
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
    setPassword(DEMO_PASSWORD);
    setFieldErrors({});
    login.reset();
  };

  return (
    <main className={styles.page}>
      <LoginBrandPanel />

      <section className={styles.formPanel} aria-labelledby="login-title">
        <div className={styles.formCard}>
          <header className={styles.formHeading}>
            <span className={styles.formEyebrow}>Acceso seguro</span>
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
                  placeholder="correo@demo.cell"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value);
                    clearFieldError("email");
                  }}
                  required
                  aria-invalid={Boolean(fieldErrors.email || login.error)}
                  aria-describedby={
                    fieldErrors.email ? "login-email-error" : undefined
                  }
                />
              </div>
              {fieldErrors.email ? (
                <span
                  id="login-email-error"
                  className={`errorText ${styles.fieldErrorText}`}
                  role="alert"
                >
                  {fieldErrors.email}
                </span>
              ) : null}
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
                  onChange={(event) => {
                    setPassword(event.target.value);
                    clearFieldError("password");
                  }}
                  required
                  aria-invalid={Boolean(fieldErrors.password || login.error)}
                  aria-describedby={
                    fieldErrors.password ? "login-password-error" : undefined
                  }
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
              {fieldErrors.password ? (
                <span
                  id="login-password-error"
                  className={`errorText ${styles.fieldErrorText}`}
                  role="alert"
                >
                  {fieldErrors.password}
                </span>
              ) : null}
            </div>

            <div className={styles.formMeta}>
              <span>Sesión JWT · vigencia definida por el servidor</span>
              <span>Token de acceso</span>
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
            >
              {login.isPending ? (
                <Loader2 size={18} className="spin" aria-hidden="true" />
              ) : null}
              {login.isPending ? "Verificando." : "Iniciar sesión"}
              {login.isPending ? null : (
                <ArrowRight size={17} aria-hidden="true" />
              )}
            </button>

            <div className={styles.divider}>Cuentas de demostración</div>

            <p className={styles.demoTitle}>
              Selecciona un perfil para autocompletar
            </p>
            <div className={styles.demoGrid}>
              {DEMO_ACCOUNTS.map((account) => {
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
              Contraseña común: <code>demo-clave-1</code>
            </p>
          </form>

          <p className={styles.legal}>
            Autenticación JWT con token de acceso. El token se guarda sólo en
            esta pestaña y se elimina al cerrar sesión; las credenciales nunca
            se persisten en el cliente.
          </p>
        </div>
      </section>
    </main>
  );
}
