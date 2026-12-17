import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { AreaChart } from "./AreaChart";
import { DonutChart } from "./DonutChart";
import { Sparkline } from "./Sparkline";

describe("AreaChart", () => {
  it("muestra estado vacío cuando no hay datos", () => {
    render(<AreaChart data={[]} ariaLabel="Serie vacía" />);
    expect(screen.getByText("Sin datos para el período seleccionado.")).toBeInTheDocument();
    expect(screen.queryByRole("img")).not.toBeInTheDocument();
  });

  it("dibuja un gráfico accesible con etiquetas, sufijo y puntos", () => {
    const { container } = render(
      <AreaChart
        data={[
          { label: "Lun", value: 10 },
          { label: "Mar", value: 20 },
          { label: "Mié", value: 15 },
        ]}
        ariaLabel="Actividad semanal"
        suffix="%"
        height={200}
      />,
    );
    const svg = screen.getByRole("img", { name: "Actividad semanal" });
    expect(svg).toBeInTheDocument();
    expect(svg.style.maxHeight).toBe("200px");
    expect(screen.getByText("Lun")).toBeInTheDocument();
    expect(screen.getByText("Mié")).toBeInTheDocument();
    expect(container.querySelectorAll("path").length).toBeGreaterThanOrEqual(2);
    expect(screen.getAllByText(/%/).length).toBeGreaterThan(0);
  });

  it("soporta un único punto sin dividir por cero y valores todos en cero", () => {
    const { container } = render(
      <AreaChart
        data={[{ label: "Hoy", value: 0 }]}
        ariaLabel="Un punto"
      />,
    );
    expect(screen.getByRole("img", { name: "Un punto" })).toBeInTheDocument();
    expect(screen.getByText("Hoy")).toBeInTheDocument();
    expect(container.querySelectorAll("path").length).toBeGreaterThanOrEqual(2);
  });

  it("muestra como máximo 6 etiquetas de eje x en series largas", () => {
    const data = Array.from({ length: 20 }, (_, index) => ({
      label: `P${index + 1}`,
      value: index + 1,
    }));
    render(<AreaChart data={data} ariaLabel="Serie larga" />);
    expect(screen.getByText("P1")).toBeInTheDocument();
    expect(screen.getByText("P20")).toBeInTheDocument();
    expect(screen.queryByText("P2")).not.toBeInTheDocument();
  });
});

describe("DonutChart", () => {
  it("calcula el total, lo muestra al centro y lista la leyenda", () => {
    const { container } = render(
      <DonutChart
        data={[
          { label: "Alta", value: 2, color: "red" },
          { label: "Media", value: 3, color: "orange" },
        ]}
        centerLabel="planes"
        ariaLabel="Distribución"
      />,
    );
    expect(screen.getByRole("img", { name: "Distribución. Total: 5" })).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("planes")).toBeInTheDocument();
    expect(screen.getByText("Alta")).toBeInTheDocument();
    expect(screen.getByText("Media")).toBeInTheDocument();
    expect(container.querySelectorAll("circle")).toHaveLength(3);
    expect(
      [...container.querySelectorAll("title")].map((node) => node.textContent),
    ).toEqual(["Alta: 2", "Media: 3"]);
  });

  it("funciona con datos vacíos o total cero", () => {
    render(
      <DonutChart
        data={[{ label: "Vacío", value: 0, color: "gray" }]}
        centerLabel="total"
        ariaLabel="Sin datos"
      />,
    );
    expect(screen.getByRole("img", { name: "Sin datos. Total: 0" })).toBeInTheDocument();
    expect(screen.getByText("Vacío")).toBeInTheDocument();
  });
});

describe("Sparkline", () => {
  it("no renderiza nada con menos de dos valores", () => {
    const { container } = render(<Sparkline values={[1]} label="Tendencia" />);
    expect(container).toBeEmptyDOMElement();
  });

  it("dibuja una polilínea con etiqueta accesible y dimensiones personalizadas", () => {
    const { container } = render(
      <Sparkline
        values={[1, 2, 3, 2]}
        label="Tendencia de vibración"
        width={120}
        height={40}
        color="blue"
      />,
    );
    const svg = screen.getByRole("img", { name: "Tendencia de vibración" });
    expect(svg).toHaveAttribute("viewBox", "0 0 120 40");
    const polyline = container.querySelector("polyline");
    expect(polyline).not.toBeNull();
    expect(polyline?.getAttribute("points")?.split(" ")).toHaveLength(4);
  });

  it("maneja series constantes sin dividir entre cero", () => {
    const { container } = render(
      <Sparkline values={[5, 5, 5]} label="Serie constante" />,
    );
    const points = container.querySelector("polyline")?.getAttribute("points") ?? "";
    expect(points).not.toContain("NaN");
  });
});
