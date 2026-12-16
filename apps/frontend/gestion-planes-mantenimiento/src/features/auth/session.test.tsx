import { beforeEach, describe, expect, it, vi } from "vitest";
import { useSessionStore, getActiveSession } from "./presentation/store/sessionStore";
import { clearPrivateState } from "./presentation/utils/clearPrivateState";
import { sessionStorageTokenStorage } from "#/shared/infrastructure/sessionStorageTokenStorage";
import { queryClient } from "#/app/queryClient";
import { makeSession, userForRole } from "#/test/factories";
import { renderHookWithQuery, createTestQueryClient } from "#/test/render";
import { waitFor } from "@testing-library/react";
import { useLogin } from "./presentation/hooks/useLogin";
import { useLogout } from "./presentation/hooks/useLogout";
import { authUseCases } from "./composition";
import { renderWithProviders } from "#/test/render";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

const futureSession = () =>
  makeSession({
    expiresAt: new Date(Date.now() + 3_600_000).toISOString(),
  });

beforeEach(() => {
  useSessionStore.setState({ session: null });
  sessionStorageTokenStorage.clearTokens();
  sessionStorage.clear();
});

describe("sessionStore", () => {
  it("guarda, limpia y persiste la sesión en sessionStorage", () => {
    const session = futureSession();
    useSessionStore.getState().setSession(session);
    expect(useSessionStore.getState().session).toEqual(session);
    const persisted = JSON.parse(
      sessionStorage.getItem("mantenia.session") ?? "{}",
    ) as { state?: { session?: unknown } };
    expect(persisted.state?.session).toMatchObject({ user: { id: "1" } });

    useSessionStore.getState().clearSession();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("descarta una sesión persistida inválida al rehidratar", async () => {
    sessionStorage.setItem(
      "mantenia.session",
      JSON.stringify({ state: { session: { user: { role: "invalido" } } } }),
    );
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("restaura una sesión persistida válida al rehidratar", async () => {
    const session = futureSession();
    sessionStorage.setItem(
      "mantenia.session",
      JSON.stringify({ state: { session } }),
    );
    await useSessionStore.persist.rehydrate();
    expect(useSessionStore.getState().session).toEqual(session);
  });
});

describe("getActiveSession", () => {
  it("devuelve la sesión cuando existe, tiene token y no expiró", () => {
    const session = futureSession();
    useSessionStore.setState({ session });
    sessionStorageTokenStorage.storeAccessToken("token");
    expect(getActiveSession()).toEqual(session);
  });

  it("sin sesión ni token devuelve null", () => {
    expect(getActiveSession()).toBeNull();
  });

  it("sin token pero con sesión guardada limpia la sesión", () => {
    useSessionStore.setState({ session: futureSession() });
    expect(getActiveSession()).toBeNull();
    expect(useSessionStore.getState().session).toBeNull();
  });

  it("con token pero sin sesión limpia el token", () => {
    sessionStorageTokenStorage.storeAccessToken("token");
    expect(getActiveSession()).toBeNull();
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
  });

  it("limpia sesión y token cuando la sesión expiró", () => {
    useSessionStore.setState({
      session: makeSession({
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      }),
    });
    sessionStorageTokenStorage.storeAccessToken("token");
    expect(getActiveSession()).toBeNull();
    expect(useSessionStore.getState().session).toBeNull();
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
  });

  it("limpia cuando la fecha de expiración no es válida", () => {
    useSessionStore.setState({
      session: makeSession({ expiresAt: "fecha-mala" }),
    });
    sessionStorageTokenStorage.storeAccessToken("token");
    expect(getActiveSession()).toBeNull();
    expect(useSessionStore.getState().session).toBeNull();
  });
});

describe("clearPrivateState", () => {
  it("limpia token, sesión y caché de queries", () => {
    useSessionStore.setState({ session: futureSession() });
    sessionStorageTokenStorage.storeAccessToken("token");
    const clear = vi.spyOn(queryClient, "clear");
    clearPrivateState();
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
    expect(useSessionStore.getState().session).toBeNull();
    expect(clear).toHaveBeenCalledOnce();
  });
});

describe("useAuthorization", () => {
  it("expone usuario, rol, permisos y reglas según la sesión", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const { useAuthorization } = await import("./presentation/hooks/useAuthorization");
    const { canManageSensors, isAdmin } = await import(
      "#/shared/domain/auth/accessSpecs"
    );
    const { result } = renderHookWithQuery(() => useAuthorization());
    expect(result.current.user?.name).toBe("Tecnico Campo");
    expect(result.current.role).toBe("technician");
    expect(result.current.hasPermission("plans.generate")).toBe(true);
    expect(result.current.hasPermission("reports.view")).toBe(false);
    expect(result.current.hasPermission("plans.review", "boss")).toBe(true);
    expect(result.current.can(canManageSensors)).toBe(true);
    expect(result.current.can(isAdmin)).toBe(false);
  });

  it("sin sesión no concede permisos ni reglas", async () => {
    const { useAuthorization } = await import("./presentation/hooks/useAuthorization");
    const { canManageSensors } = await import(
      "#/shared/domain/auth/accessSpecs"
    );
    const { result } = renderHookWithQuery(() => useAuthorization());
    expect(result.current.session).toBeNull();
    expect(result.current.user).toBeNull();
    expect(result.current.role).toBeUndefined();
    expect(result.current.hasPermission("dashboard.view")).toBe(false);
    expect(result.current.can(canManageSensors)).toBe(false);
  });
});

describe("useLogin", () => {
  it("guarda la sesión en el store al iniciar sesión correctamente", async () => {
    const session = futureSession();
    const spy = vi
      .spyOn(authUseCases, "login")
      .mockResolvedValueOnce(session);
    const { result } = renderHookWithQuery(() => useLogin());
    await result.current.mutateAsync({
      email: "ana@plantasur.demo",
      password: "secreta",
    });
    expect(spy).toHaveBeenCalledWith({
      email: "ana@plantasur.demo",
      password: "secreta",
    });
    expect(useSessionStore.getState().session).toEqual(session);
  });

  it("no cambia la sesión si el login falla", async () => {
    vi.spyOn(authUseCases, "login").mockRejectedValueOnce(new Error("Fallo"));
    const { result } = renderHookWithQuery(() => useLogin());
    await expect(
      result.current.mutateAsync({ email: "a@b.co", password: "x" }),
    ).rejects.toThrow("Fallo");
    expect(useSessionStore.getState().session).toBeNull();
  });
});

describe("useLogout", () => {
  it("limpia el estado privado y navega al login", async () => {
    useSessionStore.setState({ session: futureSession() });
    sessionStorageTokenStorage.storeAccessToken("token");
    vi.spyOn(authUseCases, "logout").mockResolvedValueOnce(undefined);
    const user = userEvent.setup();

    function Harness() {
      const { logout, isPending } = useLogout();
      return (
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={() => void logout()}
          >
            Salir
          </button>
          <span>{isPending ? "saliendo" : "listo"}</span>
        </>
      );
    }
    const { router } = renderWithProviders(<Harness />, { path: "/plans" });
    await user.click(await screen.findByRole("button", { name: "Salir" }));
    await waitFor(() =>
      expect(useSessionStore.getState().session).toBeNull(),
    );
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
    expect(authUseCases.logout).toHaveBeenCalled();
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
  });

  it("limpia la sesión y navega aunque el repositorio falle", async () => {
    useSessionStore.setState({ session: futureSession() });
    sessionStorageTokenStorage.storeAccessToken("token");
    vi.spyOn(authUseCases, "logout").mockRejectedValueOnce(new Error("red"));
    const user = userEvent.setup();
    function Harness() {
      const { logout, isPending } = useLogout();
      return (
        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            void logout().catch(() => {});
          }}
        >
          Salir
        </button>
      );
    }
    const { router } = renderWithProviders(<Harness />, { path: "/" });
    await user.click(await screen.findByRole("button", { name: "Salir" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/login"),
    );
    expect(useSessionStore.getState().session).toBeNull();
    expect(sessionStorageTokenStorage.getAccessToken()).toBeNull();
    expect(createTestQueryClient).toBeDefined();
  });
});
