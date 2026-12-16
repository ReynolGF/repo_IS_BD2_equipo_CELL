import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NavListSection } from "./NavListSection";
import { CommandPalette } from "./CommandPalette";
import { CommandPaletteItem } from "./CommandPaletteItem";
import { SideNavBar } from "./SideNavBar";
import { renderWithRouter } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useUIStore } from "#/app/state/uiStore";
import { makeSession, userForRole } from "#/test/factories";
import { NAV_SECTIONS } from "./navigation";

const summaryState = {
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
  useDashboardSummary: () => summaryState,
}));

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useUIStore.setState({ sidebarOpen: false, commandOpen: false });
  summaryState.data = undefined;
});

describe("NavListSection", () => {
  it("filtra rutas por permiso y muestra contadores solo cuando son mayores a cero", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const routes = NAV_SECTIONS[0]!.routes;
    renderWithRouter(
      <NavListSection
        name="Operación"
        routes={routes}
        badgeCounts={{ pendingReview: 3, openReinspections: 0 }}
      />,
    );
    expect(await screen.findByText("Operación")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Panel/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Planes/ })).toBeInTheDocument();
    expect(screen.getByLabelText("3 pendientes")).toHaveTextContent("3");
    expect(screen.queryByLabelText("0 pendientes")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ejecución/ })).toBeInTheDocument();
  });

  it("no renderiza nada si ninguna ruta es visible para el rol", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    renderWithRouter(
      <NavListSection
        name="Gestión"
        routes={NAV_SECTIONS[1]!.routes.filter((route) => route.to === "/tasks")}
      />,
    );
    await waitFor(() =>
      expect(screen.queryByText("Gestión")).not.toBeInTheDocument(),
    );
  });

  it("omite los contadores cuando no se pasan badgeCounts", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithRouter(
      <NavListSection name="Operación" routes={NAV_SECTIONS[0]!.routes} />,
    );
    expect(await screen.findByText("Operación")).toBeInTheDocument();
    expect(screen.queryByLabelText(/pendientes/)).not.toBeInTheDocument();
  });
});

describe("CommandPalette", () => {
  it("abre desde el store, normaliza búsqueda y navega al seleccionar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    useUIStore.setState({ commandOpen: true });
    const user = userEvent.setup();
    const { router } = renderWithRouter(<CommandPalette />);
    const search = await screen.findByRole("searchbox", {
      name: "Buscar sección",
    });
    expect(screen.getByRole("dialog", { name: "Ir a" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Panel/ })).toBeInTheDocument();

    await user.type(search, "sensores");
    expect(screen.getByRole("button", { name: /Sensores/ })).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Panel/ }),
    ).not.toBeInTheDocument();

    await user.clear(search);
    await user.type(search, "zzzz");
    expect(
      screen.getByText("No hay secciones que coincidan."),
    ).toBeInTheDocument();

    await user.clear(search);
    await user.click(screen.getByRole("button", { name: /Planes/ }));
    expect(useUIStore.getState().commandOpen).toBe(false);
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/plans"),
    );
  });

  it("Escape cierra y limpia la búsqueda al reabrir", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    useUIStore.setState({ commandOpen: true });
    const user = userEvent.setup();
    renderWithRouter(<CommandPalette />);
    const search = await screen.findByRole("searchbox");
    await user.type(search, "líneas");
    await user.keyboard("{Escape}");
    expect(useUIStore.getState().commandOpen).toBe(false);
    act(() => {
      useUIStore.setState({ commandOpen: true });
    });
    expect(await screen.findByRole("searchbox")).toHaveValue("");
  });

  it("solo muestra secciones permitidas para el rol activo", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    useUIStore.setState({ commandOpen: true });
    renderWithRouter(<CommandPalette />);
    expect(
      await screen.findByRole("button", { name: /Ejecución/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Reportes/ }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Planes/ })).not.toBeInTheDocument();
  });
});

describe("CommandPaletteItem", () => {
  it("oculta rutas sin permiso", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const plansRoute = NAV_SECTIONS[0]!.routes.find(
      (route) => route.to === "/plans",
    )!;
    renderWithRouter(
      <ul>
        <CommandPaletteItem route={plansRoute} section="Operación" onSelect={() => {}} />
      </ul>,
    );
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(screen.queryByRole("button", { name: /Planes/ })).not.toBeInTheDocument();
  });

  it("navega y notifica selección cuando el rol está autorizado", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const onSelect = vi.fn();
    const user = userEvent.setup();
    const plansRoute = NAV_SECTIONS[0]!.routes.find(
      (route) => route.to === "/plans",
    )!;
    const { router } = renderWithRouter(
      <ul>
        <CommandPaletteItem route={plansRoute} section="Operación" onSelect={onSelect} />
      </ul>,
    );
    await user.click(await screen.findByRole("button", { name: /Planes/ }));
    expect(onSelect).toHaveBeenCalledOnce();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/plans"),
    );
  });
});

describe("SideNavBar", () => {
  it("muestra las secciones permitidas y los contadores del resumen", async () => {
    summaryState.data = {
      pendingReview: 2,
      openReinspections: 4,
      equipmentAlerts: [],
    };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithRouter(<SideNavBar />);
    expect(await screen.findByLabelText("2 pendientes")).toHaveTextContent("2");
    expect(screen.getByLabelText("4 pendientes")).toHaveTextContent("4");
    expect(screen.getByRole("link", { name: /Planes/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Tareas/ })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Técnicos/ })).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Reportes/ })).toBeInTheDocument();
  });
});
