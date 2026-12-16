import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginPage } from "./LoginPage";
import { LoginBrandPanel } from "../components/LoginBrandPanel";
import { renderWithProviders } from "#/test/render";
import { authUseCases } from "../../composition";
import { useSessionStore } from "../store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import { makeSession } from "#/test/factories";

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

function renderLogin() {
  return renderWithProviders(<LoginPage />, { path: "/login" });
}

describe("LoginPage", () => {
  it("renderiza el formulario accesible, cuentas demo y panel de marca", async () => {
    renderLogin();
    expect(
      await screen.findByRole("heading", { name: "Bienvenido de nuevo" }),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toBeInTheDocument();
    expect(screen.getByLabelText("Contraseña")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Iniciar sesión/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Administrador/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Jefe de planta/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Técnico/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Operario/ })).toBeInTheDocument();
  });

  it("valida campos vacíos y formato de correo sin llamar al caso de uso", async () => {
    const loginSpy = vi.spyOn(authUseCases, "login");
    const user = userEvent.setup();
    renderLogin();
    const submit = await screen.findByRole("button", { name: /Iniciar sesión/ });
    await user.click(submit);
    expect(screen.getByText("Ingresa tu correo electrónico.")).toBeInTheDocument();
    expect(screen.getByText("Ingresa tu contraseña.")).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Correo electrónico"), "no-es-correo");
    await user.type(screen.getByLabelText("Contraseña"), "demo1234");
    await user.click(submit);
    expect(
      screen.getByText("Ingresa un correo electrónico válido."),
    ).toBeInTheDocument();
    expect(loginSpy).not.toHaveBeenCalled();
  });

  it("autocompleta credenciales demo, limpia errores y permite mostrar/ocultar contraseña", async () => {
    const user = userEvent.setup();
    renderLogin();
    const submit = await screen.findByRole("button", { name: /Iniciar sesión/ });
    await user.click(submit);
    expect(screen.getAllByRole("alert").length).toBe(2);

    await user.click(screen.getByRole("button", { name: /Técnico/ }));
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "tecnico@plantasur.demo",
    );
    const password = screen.getByLabelText("Contraseña");
    expect(password).toHaveValue("demo1234");
    expect(password).toHaveAttribute("type", "password");
    expect(screen.queryByText("Ingresa tu correo electrónico.")).not.toBeInTheDocument();

    const toggle = screen.getByRole("button", { name: "Mostrar contraseña" });
    expect(toggle).toHaveAttribute("aria-pressed", "false");
    await user.click(toggle);
    expect(screen.getByLabelText("Contraseña")).toHaveAttribute("type", "text");
    expect(
      screen.getByRole("button", { name: "Ocultar contraseña" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("envía credenciales normalizadas, guarda sesión, muestra toast y navega", async () => {
    const session = makeSession();
    const spy = vi
      .spyOn(authUseCases, "login")
      .mockResolvedValueOnce(session);
    const user = userEvent.setup();
    const { router } = renderLogin();
    await user.type(
      await screen.findByLabelText("Correo electrónico"),
      "  admin@plantasur.demo ",
    );
    await user.type(screen.getByLabelText("Contraseña"), "demo1234");
    await user.click(screen.getByRole("button", { name: /Iniciar sesión/ }));

    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith({
        email: "admin@plantasur.demo",
        password: "demo1234",
      }),
    );
    await waitFor(() =>
      expect(useSessionStore.getState().session).toEqual(session),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      tone: "success",
      title: "Sesión iniciada",
    });
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
  });

  it("deshabilita el envío mientras está pendiente y evita envíos duplicados", async () => {
    let resolveLogin!: (value: ReturnType<typeof makeSession>) => void;
    const spy = vi.spyOn(authUseCases, "login").mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        }),
    );
    const user = userEvent.setup();
    renderLogin();
    await user.type(
      await screen.findByLabelText("Correo electrónico"),
      "admin@plantasur.demo",
    );
    await user.type(screen.getByLabelText("Contraseña"), "demo1234");
    const submit = screen.getByRole("button", { name: /Iniciar sesión/ });
    await user.click(submit);
    const pending = await screen.findByRole("button", { name: "Verificando." });
    expect(pending).toBeDisabled();
    expect(spy).toHaveBeenCalledTimes(1);
    await user.click(pending);
    expect(spy).toHaveBeenCalledTimes(1);

    resolveLogin(makeSession());
    await waitFor(() =>
      expect(useSessionStore.getState().session).not.toBeNull(),
    );
  });

  it("muestra el error del servidor, conserva los datos y lo limpia al elegir cuenta demo", async () => {
    vi.spyOn(authUseCases, "login").mockRejectedValueOnce(
      new Error("Credenciales rechazadas"),
    );
    const user = userEvent.setup();
    renderLogin();
    await user.type(
      await screen.findByLabelText("Correo electrónico"),
      "admin@plantasur.demo",
    );
    await user.type(screen.getByLabelText("Contraseña"), "mala-clave");
    await user.click(screen.getByRole("button", { name: /Iniciar sesión/ }));
    const alert = await screen.findByText("Credenciales rechazadas");
    expect(alert).toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "admin@plantasur.demo",
    );
    expect(screen.getByLabelText("Contraseña")).toHaveValue("mala-clave");
    expect(screen.getByLabelText("Correo electrónico")).toHaveAttribute(
      "aria-invalid",
      "true",
    );

    await user.click(screen.getByRole("button", { name: /Operario/ }));
    expect(screen.queryByText("Credenciales rechazadas")).not.toBeInTheDocument();
    expect(screen.getByLabelText("Correo electrónico")).toHaveValue(
      "operario@plantasur.demo",
    );
  });

  it("los cambios de campo limpian su error individual", async () => {
    const user = userEvent.setup();
    renderLogin();
    await user.click(await screen.findByRole("button", { name: /Iniciar sesión/ }));
    expect(screen.getByText("Ingresa tu correo electrónico.")).toBeInTheDocument();
    await user.type(screen.getByLabelText("Correo electrónico"), "a");
    expect(screen.queryByText("Ingresa tu correo electrónico.")).not.toBeInTheDocument();
    expect(screen.getByText("Ingresa tu contraseña.")).toBeInTheDocument();
  });
});

describe("LoginBrandPanel", () => {
  it("muestra la propuesta de valor y las métricas de la planta", () => {
    render(<LoginBrandPanel />);
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("Reportes operativos")).toBeInTheDocument();
    expect(screen.getByText("24/7")).toBeInTheDocument();
    expect(screen.getByText(/Planes que se generan solos/)).toBeInTheDocument();
  });
});
