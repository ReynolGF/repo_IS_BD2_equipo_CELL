import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClientProvider } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { render } from "@testing-library/react";
import { PlansRoutePage } from "#/features/plans/presentation/pages/PlansRoutePage";
import { PlanDetailRoutePage } from "#/features/plans/presentation/pages/PlanDetailRoutePage";
import { SensorsRoutePage } from "#/features/sensores/presentation/pages/SensorsRoutePage";
import { ExecutionRoutePage } from "#/features/execution/presentation/pages/ExecutionRoutePage";
import { Route as RootRoute } from "./__root";
import { planUseCases } from "#/features/plans/composition";
import { systemUseCases } from "#/features/systems/composition";
import { executionUseCases } from "#/features/execution/composition";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { createTestQueryClient } from "#/test/render";
import {
  makeExecutionPlan,
  makePlan,
  makeSession,
  userForRole,
} from "#/test/factories";

const routerState: {
  params: Record<string, string>;
  search: Record<string, unknown>;
  pathname: string;
} = {
  params: {},
  search: {},
  pathname: "/",
};

const navigateMock = vi.fn();

vi.mock("@tanstack/react-router", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@tanstack/react-router")>();
  return {
    ...actual,
    useNavigate: () => navigateMock,
    useSearch: () => routerState.search,
    useParams: () => routerState.params,
    useRouterState: (options?: {
      select?: (state: { location: { pathname: string } }) => unknown;
    }) => {
      const state = { location: { pathname: routerState.pathname } };
      return options?.select ? options.select(state) : state;
    },
    Link: ({
      to,
      params,
      children,
      ...rest
    }: {
      to?: string;
      params?: Record<string, string>;
      children?: ReactNode;
      [key: string]: unknown;
    }) => {
      let href = typeof to === "string" ? to : "/";
      for (const [key, value] of Object.entries(params ?? {})) {
        href = href.replace(`$${key}`, value);
      }
      return (
        <a href={href} {...rest}>
          {children}
        </a>
      );
    },
    Outlet: () => <div data-testid="outlet" />,
  };
});

function renderWithClient(ui: ReactNode) {
  const client = createTestQueryClient();
  return render(
    <QueryClientProvider client={client}>{ui}</QueryClientProvider>,
  );
}

beforeEach(() => {
  routerState.params = {};
  routerState.search = {};
  routerState.pathname = "/";
  navigateMock.mockReset();
  useSessionStore.setState({ session: null });
});

describe("componentes de rutas", () => {
  it("__root renderiza el Outlet", () => {
    const Component = RootRoute.options.component!;
    render(<Component />);
    expect(screen.getByTestId("outlet")).toBeInTheDocument();
  });

  it("PlansRoutePage delega búsqueda y navegación a PlansPage", async () => {
    const initialSearch = { view: "board", q: "", status: "", line: "" };
    routerState.search = initialSearch;
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue([
      makePlan({ id: "7", code: "PM-2026-007" }),
    ]);
    const user = userEvent.setup();
    renderWithClient(<PlansRoutePage />);
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    await user.type(
      screen.getByRole("searchbox", { name: /Buscar planes/ }),
      "P",
    );
    expect(navigateMock).toHaveBeenLastCalledWith({
      to: "/plans",
      search: { ...initialSearch, q: "P" },
      replace: true,
    });
    await user.click(screen.getByRole("button", { name: "Tabla" }));
    expect(navigateMock).toHaveBeenLastCalledWith({
      to: "/plans",
      search: { ...initialSearch, view: "table" },
      replace: true,
    });
  });

  it("PlanDetailRoutePage valida el identificador y delega el detalle", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    routerState.params = { planId: "7" };
    const spy = vi
      .spyOn(planUseCases, "getPlan")
      .mockResolvedValue(makePlan({ id: "7", status: "borrador" }));
    const first = renderWithClient(<PlanDetailRoutePage />);
    expect(
      await screen.findByRole("button", { name: "Validar plan" }),
    ).toBeInTheDocument();
    expect(spy).toHaveBeenCalledWith("7");
    first.unmount();

    routerState.params = { planId: "abc" };
    const second = renderWithClient(<PlanDetailRoutePage />);
    expect(await screen.findByText("Plan no encontrado")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Volver a planes" }),
    ).toHaveAttribute("href", "/plans");
    expect(spy).toHaveBeenCalledTimes(1);
    second.unmount();
  });

  it("SensorsRoutePage delega filtros de búsqueda a SensorsPage", async () => {
    const initialSearch = {
      system: "",
      line: "",
      range: "24h",
      metric: "vibration",
    };
    routerState.search = initialSearch;
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    vi.spyOn(systemUseCases, "getSystems").mockResolvedValue([]);
    const user = userEvent.setup();
    renderWithClient(<SensorsRoutePage />);
    expect(
      await screen.findByText(
        "Sensores en vivo, tendencias y estado operativo",
      ),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Ventana histórica"), "7d");
    expect(navigateMock).toHaveBeenLastCalledWith({
      to: "/sensors",
      search: { ...initialSearch, range: "7d" },
      replace: true,
    });
    await user.click(screen.getByRole("button", { name: "Presión" }));
    expect(navigateMock).toHaveBeenLastCalledWith({
      to: "/sensors",
      search: { ...initialSearch, metric: "pressure" },
      replace: true,
    });
  });

  it("ExecutionRoutePage delega la selección de plan a ExecutionPage", async () => {
    routerState.search = { plan: "" };
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([
      makeExecutionPlan({
        id: "7",
        code: "PM-2026-007",
        status: "en-ejecucion",
      }),
      makeExecutionPlan({ id: "8", code: "PM-2026-008", status: "asignado" }),
    ]);
    vi.spyOn(executionUseCases, "getOperatorOverview").mockResolvedValue({
      plans: [],
      lines: [],
    });
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue([]);
    const user = userEvent.setup();
    renderWithClient(<ExecutionRoutePage />);
    await user.click(
      await screen.findByRole("button", { name: /PM-2026-008/ }),
    );
    await waitFor(() =>
      expect(navigateMock).toHaveBeenCalledWith({
        to: "/execution",
        search: { plan: "8" },
        replace: true,
      }),
    );
  });
});
