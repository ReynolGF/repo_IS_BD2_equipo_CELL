import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConfirmDialog } from "./ConfirmDialog";
import { DetailModal } from "./DetailModal";
import { DetailList } from "./DetailList";

describe("ConfirmDialog", () => {
  it("muestra título, descripción, nota y botones con etiquetas por defecto", () => {
    render(
      <ConfirmDialog
        open
        title="Eliminar elemento"
        description="¿Seguro?"
        note="Esta acción no se puede deshacer"
        onConfirm={() => {}}
        onClose={() => {}}
      />,
    );
    expect(screen.getByRole("dialog", { name: "Eliminar elemento" })).toBeInTheDocument();
    expect(screen.getByText("¿Seguro?")).toBeInTheDocument();
    expect(screen.getByText("Esta acción no se puede deshacer")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "Eliminar" })).toBeEnabled();
  });

  it("invoca onConfirm y onClose desde los botones", async () => {
    const onConfirm = vi.fn();
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        title="Eliminar"
        description="Desc"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );
    await user.click(screen.getByRole("button", { name: "Eliminar" }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    expect(onConfirm).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("en estado loading muestra confirmando, deshabilita botones e impide cerrar", async () => {
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        title="Eliminando"
        description="Desc"
        loading
        confirmLabel="Eliminar"
        confirmingLabel="Eliminando…"
        error="No se pudo eliminar"
        onConfirm={onConfirm}
        onClose={onClose}
      />,
    );
    expect(screen.getByRole("button", { name: "Eliminando…" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Cancelar" })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("No se pudo eliminar");
    await user.keyboard("{Escape}");
    expect(onClose).not.toHaveBeenCalled();
  });

  it("en estado normal permite cerrar con Escape", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <ConfirmDialog
        open
        title="Cerrar"
        description="Desc"
        confirmLabel="Confirmar"
        confirmingLabel="Confirmando"
        onConfirm={() => {}}
        onClose={onClose}
      />,
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledOnce();
  });
});

describe("DetailModal", () => {
  it("oculta contenido y muestra carga mientras loading", () => {
    render(
      <DetailModal open onClose={() => {}} title="Detalle" loading>
        <p>Contenido</p>
      </DetailModal>,
    );
    expect(screen.getByRole("status")).toHaveTextContent("Cargando detalle…");
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
  });

  it("muestra error con reintento y oculta contenido", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    render(
      <DetailModal
        open
        onClose={() => {}}
        title="Detalle"
        error
        errorMessage="Fallo de detalle"
        onRetry={onRetry}
      >
        <p>Contenido</p>
      </DetailModal>,
    );
    expect(screen.getByText("Fallo de detalle")).toBeInTheDocument();
    expect(screen.queryByText("Contenido")).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("muestra children y footer cuando hay datos", () => {
    render(
      <DetailModal
        open
        onClose={() => {}}
        title="Detalle"
        description="Desc"
        footer={<button type="button">Acción</button>}
      >
        <DetailList items={[{ label: "Estado", value: "Activo" }]} />
      </DetailModal>,
    );
    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Acción" })).toBeInTheDocument();
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
