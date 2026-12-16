import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppShell } from "./AppShell";
import { renderWithRouter } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "../state/toastStore";
import { useUIStore } from "../state/uiStore";
import { sessionStorageTokenStorage } from "#/shared/infrastructure/sessionStorageTokenStorage";
import { makeSession, userForRole } from "#/test/factories";

const summaryState = {
  data: {
    pendingReview: 1,
    openReinspections: 0,
    equipmentAlerts: [],
  },
};

vi.mock("#/features/dashboard/presentation/hooks/useDashboardSummary", () => ({
  useDashboardSummary: () => summaryState,
}));

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
  useUIStore.setState({ sidebarOpen: false, commandOpen: false });
  sessionStorageTokenStorage.clearTokens();
});

function renderShell() {
  return renderWithRouter(
    <AppShell>
      <p>Contenido de la página</p>
    </AppShell>,
    { path: "/plans" },
  );
}

describe("AppShell", () => {
  it("muestra el estado de sesión no disponible cuando no hay usuario", async () => {
    renderShell();
    expect(
      await screen.findByText("Tu sesión ya no está disponible"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Contenido de la página")).not.toBeInTheDocument();
  });

  it("renderiza navegación, usuario, título de página y contenido", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin", { name: "Ana Pérez" }) }),
    });
    renderShell();
    expect(await screen.findByText("Contenido de la página")).toBeInTheDocument();
    expect(screen.getByText("Ana Pérez")).toBeInTheDocument();
    expect(screen.getByLabelText("Navegación principal")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "MantenIA, ir al panel" })).toHaveAttribute(
      "href",
      "/",
    );
    expect(screen.getByRole("button", { name: "Buscar en la aplicación" })).toBeInTheDocument();
    await waitFor(() =>
      expect(document.title).toBe("Planes de mantenimiento · MantenIA"),
    );
  });

  it("abre la paleta con la tecla / pero no mientras se escribe", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderShell();
    await screen.findByText("Contenido de la página");
    const input = document.createElement("input");
    document.body.appendChild(input);
    fireEvent.keyDown(input, { key: "/" });
    expect(useUIStore.getState().commandOpen).toBe(false);
    input.remove();
    fireEvent.keyDown(window, { key: "/" });
    expect(useUIStore.getState().commandOpen).toBe(true);
    useUIStore.setState({ commandOpen: false });
    fireEvent.keyDown(window, { key: "/", ctrlKey: true });
    expect(useUIStore.getState().commandOpen).toBe(false);
  });

  it("abre y cierra el menú lateral con botones y overlay", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderShell();
    await screen.findByText("Contenido de la página");
    const openButton = screen.getByRole("button", {
      name: "Abrir menú de navegación",
    });
    expect(openButton).toHaveAttribute("aria-expanded", "false");
    await user.click(openButton);
    expect(useUIStore.getState().sidebarOpen).toBe(true);
    expect(openButton).toHaveAttribute("aria-expanded", "true");
    await user.click(
      screen.getByRole("button", { name: "Cerrar menú de navegación" }),
    );
    expect(useUIStore.getState().sidebarOpen).toBe(false);
    useUIStore.setState({ sidebarOpen: true });
    await user.click(screen.getByRole("button", { name: "Cerrar menú" }));
    expect(useUIStore.getState().sidebarOpen).toBe(false);
  });

  it("abre la paleta desde el botón de búsqueda", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderShell();
    await user.click(await screen.findByRole("button", { name: "Buscar en la aplicación" }));
    expect(useUIStore.getState().commandOpen).toBe(true);
  });

  it("cierra sesión: limpia token, sesión y navega a login", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    sessionStorageTokenStorage.storeAccessToken("token-demo");
    const user = userEvent.setup();
    const { router } = renderShell();
    await screen.findByText("Contenido de la página");
    await user.click(screen.getByRole("button", { name: "Cerrar sesión" }));
    await waitFor(() =>
      expect(useSessionStore.getState().session).toBeNull(),
    );
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
  });

  it("detecta una sesión expirada al montar, limpia el estado y avisa", async () => {
    const expired = makeSession({
      user: userForRole("admin"),
      expiresAt: new Date(Date.now() - 1000).toISOString(),
    });
    useSessionStore.setState({ session: expired });
    sessionStorageTokenStorage.storeAccessToken("token-viejo");
    const { router } = renderShell();
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]).toMatchObject({
        tone: "info",
        title: "Sesión finalizada",
      }),
    );
    expect(useSessionStore.getState().session).toBeNull();
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
  });

  it("reacciona al evento global de sesión expirada", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    sessionStorageTokenStorage.storeAccessToken("token");
    const { router } = renderShell();
    await screen.findByText("Contenido de la página");
    act(() => {
      window.dispatchEvent(new CustomEvent("mantenia:session-expired"));
    });
    await waitFor(() =>
      expect(useSessionStore.getState().session).toBeNull(),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe("Sesión finalizada");
    expect(
      useToastStore.getState().toasts[0]?.description,
    ).toContain("token dejó de ser válido");
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
  });

  it("el estado de sesión no disponible permite ir al login", async () => {
    const user = userEvent.setup();
    const { router } = renderShell();
    await screen.findByText("Tu sesión ya no está disponible");
    await user.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
  });
});
