import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NotificationsMenu } from "./NotificationsMenu";
import { renderWithRouter } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeSession, userForRole } from "#/test/factories";

const state = {
  data: undefined as
    | undefined
    | {
        pendingReview: number;
        openReinspections: number;
        equipmentAlerts: Array<{
          id: string;
          name: string;
          status: "in-risk" | "stoped";
          updatedAt: string;
        }>;
      },
};

vi.mock("#/features/dashboard/presentation/hooks/useDashboardSummary", () => ({
  useDashboardSummary: () => state,
}));

beforeEach(() => {
  state.data = undefined;
  useSessionStore.setState({ session: null });
});

describe("NotificationsMenu", () => {
  it("sin datos muestra botón sin contador y panel vacío al abrir", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithRouter(<NotificationsMenu />);
    const button = await screen.findByRole("button", { name: "Notificaciones" });
    await user.click(button);
    expect(screen.getByRole("dialog", { name: "Notificaciones" })).toBeInTheDocument();
    expect(screen.getByText("Sin novedades por ahora.")).toBeInTheDocument();
    expect(screen.getByText("0 novedades")).toBeInTheDocument();
  });

  it("resume pendientes, alertas y reinspecciones con enlaces y contador accesible", async () => {
    state.data = {
      pendingReview: 2,
      openReinspections: 1,
      equipmentAlerts: [
        {
          id: "10",
          name: "Bomba",
          status: "in-risk",
          updatedAt: new Date().toISOString(),
        },
        {
          id: "11",
          name: "Motor",
          status: "stoped",
          updatedAt: new Date().toISOString(),
        },
      ],
    };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithRouter(<NotificationsMenu />);
    const button = await screen.findByRole("button", {
      name: "Notificaciones, 5 nuevas",
    });
    await user.click(button);
    expect(screen.getByText("5 novedades")).toBeInTheDocument();
    expect(screen.getByText("2 planes por revisar")).toBeInTheDocument();
    expect(screen.getByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Motor")).toBeInTheDocument();
    expect(screen.getByText(/En riesgo/)).toBeInTheDocument();
    expect(screen.getByText(/Detenido/)).toBeInTheDocument();
    expect(screen.getByText("1 reinspección abierta")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver reportes/ })).toHaveAttribute(
      "href",
      "/reports",
    );
  });

  it("oculta pendientes de revisión sin permiso de planes pero mantiene el enlace a reportes", async () => {
    state.data = {
      pendingReview: 0,
      openReinspections: 0,
      equipmentAlerts: [],
    };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const user = userEvent.setup();
    renderWithRouter(<NotificationsMenu />);
    await user.click(
      await screen.findByRole("button", { name: /Notificaciones/ }),
    );
    expect(screen.queryByText(/planes por revisar/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver reportes/ })).toHaveAttribute(
      "href",
      "/reports",
    );
    expect(screen.getByText("Sin novedades por ahora.")).toBeInTheDocument();
  });

  it("cierra el panel al navegar desde pendientes, alertas, reinspecciones y reportes", async () => {
    state.data = {
      pendingReview: 1,
      openReinspections: 1,
      equipmentAlerts: [
        {
          id: "10",
          name: "Bomba",
          status: "in-risk",
          updatedAt: new Date().toISOString(),
        },
      ],
    };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    const { router } = renderWithRouter(<NotificationsMenu />);
    const bell = await screen.findByRole("button", {
      name: /Notificaciones/,
    });

    await user.click(bell);
    await user.click(screen.getByRole("link", { name: /planes por revisar/ }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/plans"),
    );

    await user.click(
      await screen.findByRole("button", { name: /Notificaciones/ }),
    );
    await user.click(screen.getByRole("link", { name: /Bomba/ }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/systems"),
    );

    await user.click(
      await screen.findByRole("button", { name: /Notificaciones/ }),
    );
    await user.click(
      screen.getByRole("link", { name: /reinspección abierta/ }),
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/execution"),
    );

    await user.click(
      await screen.findByRole("button", { name: /Notificaciones/ }),
    );
    await user.click(screen.getByRole("link", { name: /Ver reportes/ }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/reports"),
    );
  });

  it("cierra con Escape, con clic fuera y con el botón Cerrar", async () => {
    state.data = {
      pendingReview: 0,
      openReinspections: 0,
      equipmentAlerts: [],
    };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithRouter(
      <div>
        <button type="button">Fuera</button>
        <NotificationsMenu />
      </div>,
    );
    const bell = await screen.findByRole("button", { name: "Notificaciones" });
    await user.click(bell);
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(bell);
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();

    await user.click(bell);
    act(() => {
      fireEvent.mouseDown(screen.getByRole("button", { name: "Fuera" }));
    });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
