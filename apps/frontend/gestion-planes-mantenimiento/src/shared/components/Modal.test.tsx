import { afterEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { Modal } from "./Modal";

const originalOffsetParent = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "offsetParent",
);

function mockVisibleLayout() {
  Object.defineProperty(HTMLElement.prototype, "offsetParent", {
    configurable: true,
    get() {
      return this.parentElement;
    },
  });
}

afterEach(() => {
  if (originalOffsetParent) {
    Object.defineProperty(
      HTMLElement.prototype,
      "offsetParent",
      originalOffsetParent,
    );
  }
  document.body.style.overflow = "";
});

describe("Modal", () => {
  it("no renderiza nada cuando open es false", () => {
    render(
      <Modal open={false} onClose={() => {}} title="Título">
        Contenido
      </Modal>,
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("renderiza en un portal con título, descripción, cuerpo y footer", () => {
    const { container } = render(
      <Modal
        open
        onClose={() => {}}
        title="Confirmar"
        description="Descripción del diálogo"
        footer={<button type="button">Aceptar</button>}
      >
        <p>Contenido interno</p>
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Confirmar" });
    expect(dialog).toHaveAccessibleDescription("Descripción del diálogo");
    expect(container).not.toContainElement(dialog);
    expect(screen.getByText("Contenido interno")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Aceptar" })).toBeInTheDocument();
  });

  it("enfoca el elemento data-autofocus, bloquea el scroll y restaura al cerrar", () => {
    const trigger = document.createElement("button");
    trigger.textContent = "Abrir";
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = render(
      <Modal open onClose={() => {}} title="Foco">
        <button type="button">Primero</button>
        <input data-autofocus="true" aria-label="Campo preferido" />
      </Modal>,
    );
    expect(screen.getByLabelText("Campo preferido")).toHaveFocus();
    expect(document.body.style.overflow).toBe("hidden");
    unmount();
    expect(trigger).toHaveFocus();
    expect(document.body.style.overflow).toBe("");
    trigger.remove();
  });

  it("enfoca el primer focusable si no hay data-autofocus", () => {
    render(
      <Modal open onClose={() => {}} title="Foco">
        <button type="button">Primero</button>
        <button type="button">Segundo</button>
      </Modal>,
    );
    expect(screen.getByRole("button", { name: "Cerrar diálogo" })).toHaveFocus();
  });

  it("cierra con Escape, con el botón de cerrar y con clic en el overlay", async () => {
    const onClose = vi.fn();
    const user = userEvent.setup();
    render(
      <Modal open onClose={onClose} title="Cierre">
        <p>Contenido</p>
      </Modal>,
    );
    await user.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.mouseDown(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(2);

    fireEvent.mouseDown(screen.getByRole("dialog").parentElement as HTMLElement);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it("usa siempre el onClose más reciente al pulsar Escape", async () => {
    const first = vi.fn();
    const second = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <Modal open onClose={first} title="Actualizable">
        <p>x</p>
      </Modal>,
    );
    rerender(
      <Modal open onClose={second} title="Actualizable">
        <p>x</p>
      </Modal>,
    );
    await user.keyboard("{Escape}");
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });

  it("atrapa el foco con Tab y Shift+Tab entre el primer y último elemento", async () => {
    mockVisibleLayout();
    const user = userEvent.setup();
    render(
      <Modal
        open
        onClose={() => {}}
        title="Trampa"
        footer={<button type="button">Final</button>}
      >
        <button type="button">Inicio</button>
      </Modal>,
    );
    const closeButton = screen.getByRole("button", { name: "Cerrar diálogo" });
    const finalButton = screen.getByRole("button", { name: "Final" });
    expect(closeButton).toHaveFocus();
    await user.tab({ shift: true });
    expect(finalButton).toHaveFocus();
    await user.tab();
    expect(closeButton).toHaveFocus();
  });

  it("permite renderizar una variante ancha y contenido controlado externamente", async () => {
    const user = userEvent.setup();
    function Harness() {
      const [open, setOpen] = useState(false);
      return (
        <>
          <button type="button" onClick={() => setOpen(true)}>
            Abrir
          </button>
          <Modal
            open={open}
            onClose={() => setOpen(false)}
            title="Controlado"
            wide
          >
            <button type="button" onClick={() => setOpen(false)}>
              Cerrar desde dentro
            </button>
          </Modal>
        </>
      );
    }
    render(<Harness />);
    await user.click(screen.getByRole("button", { name: "Abrir" }));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await user.click(
      screen.getByRole("button", { name: "Cerrar desde dentro" }),
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
