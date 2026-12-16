import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastViewport } from "./ToastViewport";
import { useToastStore } from "../state/toastStore";

describe("ToastViewport", () => {
  it("no renderiza nada sin toasts", () => {
    useToastStore.setState({ toasts: [] });
    render(<ToastViewport />);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("renderiza toasts con rol según tono, descripción opcional y cierre manual", async () => {
    const user = userEvent.setup();
    useToastStore.setState({
      toasts: [
        { id: "t1", tone: "success", title: "Guardado", description: "Listo" },
        { id: "t2", tone: "error", title: "Fallo" },
        { id: "t3", tone: "info", title: "Aviso" },
      ],
    });
    render(<ToastViewport />);
    expect(screen.getByText("Guardado")).toBeInTheDocument();
    expect(screen.getByText("Listo")).toBeInTheDocument();
    expect(screen.getAllByRole("status")).toHaveLength(2);
    expect(screen.getByRole("alert")).toHaveTextContent("Fallo");

    const closeButtons = screen.getAllByRole("button", {
      name: "Cerrar notificación",
    });
    await user.click(closeButtons[1]!);
    expect(screen.queryByText("Fallo")).not.toBeInTheDocument();
    expect(useToastStore.getState().toasts.map((toast) => toast.id)).toEqual([
      "t1",
      "t3",
    ]);
  });
});
