import { beforeEach, describe, expect, it } from "vitest";
import { act, screen } from "@testing-library/react";
import { PermissionGate } from "./PermissionGate";
import { renderWithRouter } from "#/test/render";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { makeSession, userForRole } from "#/test/factories";

beforeEach(() => {
  useSessionStore.setState({ session: null });
});

describe("PermissionGate", () => {
  it("muestra los children cuando el usuario tiene el permiso", async () => {
    useSessionStore.setState({ session: makeSession({ user: userForRole("admin") }) });
    renderWithRouter(
      <PermissionGate permission="reports.view">
        <p>Contenido permitido</p>
      </PermissionGate>,
    );
    expect(await screen.findByText("Contenido permitido")).toBeInTheDocument();
  });

  it("muestra estado de acceso denegado con enlace al panel cuando falta el permiso", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderWithRouter(
      <PermissionGate permission="lines.manage">
        <p>Contenido restringido</p>
      </PermissionGate>,
    );
    expect(
      await screen.findByText("Esta sección no está disponible para tu perfil"),
    ).toBeInTheDocument();
    expect(screen.queryByText("Contenido restringido")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver al panel" })).toHaveAttribute(
      "href",
      "/",
    );
  });

  it("deniega el acceso cuando no hay sesión", async () => {
    renderWithRouter(
      <PermissionGate permission="dashboard.view">
        <p>Privado</p>
      </PermissionGate>,
    );
    expect(
      await screen.findByText("Esta sección no está disponible para tu perfil"),
    ).toBeInTheDocument();
  });

  it("reacciona cuando cambia la sesión activa", async () => {
    renderWithRouter(
      <PermissionGate permission="plans.assign">
        <p>Asignar</p>
      </PermissionGate>,
    );
    expect(await screen.findByText(/no está disponible/)).toBeInTheDocument();
    act(() => {
      useSessionStore.setState({
        session: makeSession({ user: userForRole("admin") }),
      });
    });
    expect(await screen.findByText("Asignar")).toBeInTheDocument();
  });
});
