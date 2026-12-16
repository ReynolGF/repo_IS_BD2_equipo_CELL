import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { DataTable, type Column } from "./DataTable";

interface Row {
  id: string;
  name: string | null;
  score: number | null;
  date: Date | null;
}

const rows: Row[] = [
  { id: "1", name: "Beta", score: 20, date: new Date("2026-02-01") },
  { id: "2", name: "alpha", score: 3, date: new Date("2026-01-01") },
  { id: "3", name: null, score: null, date: null },
];

const columns: Column<Row>[] = [
  { key: "name", header: "Nombre", accessor: (row) => row.name, sortable: true },
  { key: "score", header: "Puntaje", accessor: (row) => row.score, sortable: true, align: "right" },
  {
    key: "date",
    header: "Fecha",
    accessor: (row) => row.date,
    sortable: true,
    render: (row) =>
      row.date ? <span>{row.date.toISOString().slice(0, 10)}</span> : <span>Sin fecha</span>,
  },
  { key: "fixed", header: "Fija", accessor: () => "fijo" },
];

function bodyRows() {
  const table = screen.getByRole("table");
  const [, ...body] = within(table).getAllByRole("row");
  return body.map((row) => within(row).getAllByRole("cell").map((cell) => cell.textContent));
}

describe("DataTable", () => {
  it("renderiza caption accesible, cabeceras y filas con render personalizado", () => {
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Tabla de prueba"
      />,
    );
    expect(screen.getByRole("table", { name: "Tabla de prueba" })).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "Nombre" })).toBeInTheDocument();
    expect(screen.getByText("Sin fecha")).toBeInTheDocument();
    expect(bodyRows()).toEqual([
      ["Beta", "20", "2026-02-01", "fijo"],
      ["alpha", "3", "2026-01-01", "fijo"],
      ["—", "—", "Sin fecha", "fijo"],
    ]);
  });

  it("ordena ascendentemente por la primera columna ordenable y alterna dirección", async () => {
    const onSortChange = vi.fn();
    const user = userEvent.setup();
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Orden"
        onSortChange={onSortChange}
      />,
    );
    const nameHeader = screen.getByRole("columnheader", { name: /Nombre/ });
    expect(nameHeader).toHaveAttribute("aria-sort", "none");

    await user.click(screen.getByRole("button", { name: "Ordenar por Nombre" }));
    expect(screen.getByRole("button", { name: "Ordenar por Nombre" })).toBeInTheDocument();
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
    expect(bodyRows().map((row) => row[0])).toEqual(["alpha", "Beta", "—"]);
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", direction: "asc" });

    await user.click(screen.getByRole("button", { name: "Ordenar por Nombre" }));
    expect(nameHeader).toHaveAttribute("aria-sort", "descending");
    expect(bodyRows().map((row) => row[0])).toEqual(["—", "Beta", "alpha"]);
    expect(onSortChange).toHaveBeenLastCalledWith({ key: "name", direction: "desc" });

    await user.click(screen.getByRole("button", { name: "Ordenar por Nombre" }));
    expect(nameHeader).toHaveAttribute("aria-sort", "ascending");
  });

  it("ordena números y fechas con comparadores numéricos y cronológicos", async () => {
    const user = userEvent.setup();
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Tipos"
        initialSort={{ key: "score", direction: "asc" }}
      />,
    );
    expect(bodyRows().map((row) => row[1])).toEqual(["3", "20", "—"]);
    await user.click(screen.getByRole("button", { name: "Ordenar por Fecha" }));
    expect(bodyRows().map((row) => row[2])).toEqual([
      "2026-01-01",
      "2026-02-01",
      "Sin fecha",
    ]);
  });

  it("usa initialSort y no convierte en botón columnas no ordenables", () => {
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Inicial"
        initialSort={{ key: "score", direction: "desc" }}
      />,
    );
    expect(bodyRows().map((row) => row[1])).toEqual(["—", "20", "3"]);
    expect(screen.queryByRole("button", { name: "Ordenar por Fija" })).not.toBeInTheDocument();
  });

  it("muestra emptyMessage cuando no hay filas", () => {
    render(
      <DataTable
        rows={[]}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Vacía"
        emptyMessage="Nada por aquí"
      />,
    );
    expect(screen.getByText("Nada por aquí")).toBeInTheDocument();
    expect(screen.getAllByRole("row")).toHaveLength(2);
  });

  it("notifica clicks en fila pero ignora clics sobre elementos interactivos", async () => {
    const onRowClick = vi.fn();
    const user = userEvent.setup();
    const interactiveColumns: Column<Row>[] = [
      ...columns,
      {
        key: "action",
        header: "Acción",
        accessor: () => "",
        render: (row) => (
          <button type="button" onClick={() => onRowClick(`boton-${row.id}`)}>
            Abrir {row.id}
          </button>
        ),
      },
    ];
    render(
      <DataTable
        rows={rows}
        columns={interactiveColumns}
        getRowId={(row) => row.id}
        caption="Clic"
        onRowClick={(row) => onRowClick(`fila-${row.id}`)}
      />,
    );
    await user.click(screen.getByText("Beta"));
    expect(onRowClick).toHaveBeenCalledWith("fila-1");

    await user.click(screen.getByRole("button", { name: "Abrir 2" }));
    expect(onRowClick).toHaveBeenCalledWith("boton-2");
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("permite activar fila con Enter y Espacio usando teclado", async () => {
    const onRowClick = vi.fn();
    const user = userEvent.setup();
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Teclado"
        onRowClick={(row) => onRowClick(row.id)}
      />,
    );
    const firstRow = screen.getAllByRole("row")[1] as HTMLElement;
    firstRow.focus();
    await user.keyboard("{Enter}");
    expect(onRowClick).toHaveBeenLastCalledWith("1");
    await user.keyboard(" ");
    expect(onRowClick).toHaveBeenLastCalledWith("1");
    await user.keyboard("{ArrowDown}");
    expect(onRowClick).toHaveBeenCalledTimes(2);
  });

  it("sin onRowClick las filas no son interactivas ni reciben foco", () => {
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Estática"
      />,
    );
    const row = screen.getAllByRole("row")[1] as HTMLElement;
    expect(row).not.toHaveAttribute("tabindex");
    expect(row).not.toHaveAttribute("data-clickable");
  });

  it("con onRowClick las filas son enfocables y marcadas como clicables", () => {
    render(
      <DataTable
        rows={rows}
        columns={columns}
        getRowId={(row) => row.id}
        caption="Interactiva"
        onRowClick={() => {}}
      />,
    );
    const row = screen.getAllByRole("row")[1] as HTMLElement;
    expect(row).toHaveAttribute("tabindex", "0");
    expect(row).toHaveAttribute("data-clickable", "true");
  });
});
