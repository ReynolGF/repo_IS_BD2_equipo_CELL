import { afterEach, describe, expect, it, vi } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StatusPage } from "../components/StatusPage";
import { NotFoundPage } from "./NotFoundPage";
import { ErrorPage } from "./ErrorPage";
import { renderWithRouter } from "#/test/render";
import { MapPinOff } from "lucide-react";

const originalHistoryLength = Object.getOwnPropertyDescriptor(
  window.history,
  "length",
);

afterEach(() => {
  if (originalHistoryLength) {
    Object.defineProperty(window.history, "length", originalHistoryLength);
  }
  vi.restoreAllMocks();
});

describe("StatusPage", () => {
  it("muestra código, textos, ruta, referencia de soporte, diagnóstico y acciones", async () => {
    renderWithRouter(
      <StatusPage
        code="500"
        codeCaption="Fallo"
        badge="Error"
        title="Algo falló"
        description="Descripción del fallo"
        documentTitle="Fallo — MantenIA"
        path="/ruta-intentada"
        supportRef="SUP-123"
        diagnosticTitle="Diagnóstico"
        diagnosticStatus="Estado"
        diagnosticAction="Acción"
        icon={MapPinOff}
        actions={<button type="button">Reintentar</button>}
        variant="error"
      />,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "Algo falló" }),
    ).toBeInTheDocument();
    expect(screen.getAllByText("500").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Fallo").length).toBeGreaterThan(0);
    expect(screen.getByText("Descripción del fallo")).toBeInTheDocument();
    expect(screen.getByText("/ruta-intentada")).toBeInTheDocument();
    expect(screen.getByText("SUP-123")).toBeInTheDocument();
    expect(screen.getByText("Diagnóstico")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar" })).toBeInTheDocument();
  });

  it("usa texto de soporte por defecto cuando no se pasa referencia", async () => {
    renderWithRouter(
      <StatusPage
        code="404"
        codeCaption="No encontrado"
        badge="Error 404"
        title="No existe"
        description="Desc"
        documentTitle=""
        diagnosticTitle="Diag"
        diagnosticStatus="Sin ruta"
        diagnosticAction="Volver"
        icon={MapPinOff}
        actions={null}
        compactCode
      />,
    );
    expect(
      await screen.findByText(/Ruta verificada por el sistema/),
    ).toBeInTheDocument();
    expect(screen.queryByText("Ruta solicitada")).not.toBeInTheDocument();
  });
});

describe("NotFoundPage", () => {
  it("muestra la ruta actual y navega atrás usando el historial", async () => {
    Object.defineProperty(window.history, "length", {
      configurable: true,
      value: 2,
    });
    const backSpy = vi
      .spyOn(window.history, "back")
      .mockImplementation(() => {});
    const user = userEvent.setup();
    renderWithRouter(<NotFoundPage />, { path: "/ruta-inexistente" });
    expect(await screen.findByText("/ruta-inexistente")).toBeInTheDocument();
    expect(screen.getByText("La ruta no existe")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Volver atrás" }));
    expect(backSpy).toHaveBeenCalled();
  });

  it("redirige al inicio si no hay historial previo", async () => {
    Object.defineProperty(window.history, "length", {
      configurable: true,
      value: 1,
    });
    const originalLocation = window.location;
    const assign = vi.fn();
    Object.defineProperty(window, "location", {
      configurable: true,
      value: { ...originalLocation, assign },
    });
    const user = userEvent.setup();
    renderWithRouter(<NotFoundPage />, { path: "/otra" });
    await screen.findByText("La ruta no existe");
    await user.click(screen.getByRole("button", { name: "Volver atrás" }));
    expect(assign).toHaveBeenCalledWith("/");
    Object.defineProperty(window, "location", {
      configurable: true,
      value: originalLocation,
    });
  });
});

describe("ErrorPage", () => {
  it("muestra referencia de soporte, permite reintentar y volver al panel", async () => {
    const reset = vi.fn();
    const user = userEvent.setup();
    renderWithRouter(
      <ErrorPage
        reset={reset}
        error={new Error("boom")}
        info={{ componentStack: "" }}
      />,
    );
    expect(await screen.findByText(/Referencia de soporte/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reset).toHaveBeenCalledOnce();
    expect(screen.getByRole("link", { name: "Volver al panel" })).toHaveAttribute(
      "href",
      "/",
    );
  });
});
