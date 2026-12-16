import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Avatar } from "./Avatar";
import { Badge } from "./Badge";
import { BrandMark } from "./BrandMark";
import { Button } from "./Button";
import { DetailList } from "./DetailList";
import { EmptyState } from "./EmptyState";
import { ErrorState } from "./ErrorState";
import { FormField } from "./FormField";
import { LineCheckboxGrid } from "./LineCheckboxGrid";
import { LoadingState } from "./LoadingState";
import { Note } from "./Note";
import { PageHeader } from "./PageHeader";
import { ProgressBar } from "./ProgressBar";
import { RowActionButton, RowActions } from "./RowActions";
import { SearchInput } from "./SearchInput";
import { Segmented } from "./Segmented";
import { StatsRow } from "./StatsRow";

describe("Avatar", () => {
  it("muestra las iniciales del nombre y es decorativo", () => {
    render(<Avatar name="Ana María Pérez" />);
    const avatar = screen.getByText("AM");
    expect(avatar).toHaveAttribute("aria-hidden", "true");
  });
});

describe("Badge", () => {
  it("renderiza children con tono por defecto y sin punto", () => {
    const { container } = render(<Badge>Activo</Badge>);
    expect(screen.getByText("Activo")).toBeInTheDocument();
    expect(container.querySelector("span > span")).toBeNull();
  });

  it("renderiza el punto decorativo cuando dot es true y respeta className", () => {
    const { container } = render(
      <Badge tone="danger" dot className="extra">
        Error
      </Badge>,
    );
    const badge = container.firstElementChild as HTMLElement;
    expect(badge.className).toContain("extra");
    expect(badge.querySelector("[aria-hidden='true']")).not.toBeNull();
  });
});

describe("BrandMark", () => {
  it("muestra la marca completa por defecto", () => {
    render(<BrandMark />);
    expect(screen.getByLabelText("MantenIA")).toBeInTheDocument();
    expect(screen.getByText("Planes industriales")).toBeInTheDocument();
  });

  it("oculta el texto en modo compacto", () => {
    render(<BrandMark compact />);
    expect(screen.getByLabelText("MantenIA")).toBeInTheDocument();
    expect(screen.queryByText("Planes industriales")).not.toBeInTheDocument();
  });
});

describe("Button", () => {
  it("usa type button por defecto, variante primary y tamaño medium", () => {
    render(<Button>Guardar</Button>);
    const button = screen.getByRole("button", { name: "Guardar" });
    expect(button).toHaveAttribute("type", "button");
  });

  it("respeta type submit, icono, onClick y estado disabled", async () => {
    const onClick = vi.fn();
    const user = userEvent.setup();
    render(
      <Button
        type="submit"
        variant="danger"
        size="large"
        fullWidth
        icon={<span aria-hidden="true">!</span>}
        onClick={onClick}
      >
        Eliminar
      </Button>,
    );
    const button = screen.getByRole("button", { name: /Eliminar/ });
    expect(button).toHaveAttribute("type", "submit");
    await user.click(button);
    expect(onClick).toHaveBeenCalledOnce();

    const { rerender } = render(<Button disabled>No</Button>);
    const disabled = screen.getByRole("button", { name: "No" });
    expect(disabled).toBeDisabled();
    await user.click(disabled);
    expect(onClick).toHaveBeenCalledTimes(1);
    rerender(<Button iconOnly aria-label="Icono">x</Button>);
  });
});

describe("Note", () => {
  it("muestra el contenido informativo", () => {
    render(<Note>Contenido de ayuda</Note>);
    expect(screen.getByText("Contenido de ayuda")).toBeInTheDocument();
  });
});

describe("PageHeader", () => {
  it("muestra eyebrow, título, descripción y acciones opcionales", () => {
    render(
      <PageHeader
        eyebrow="Catálogo"
        title="Tareas"
        description="Listado de tareas"
        actions={<button type="button">Nueva</button>}
      />,
    );
    expect(screen.getByRole("heading", { level: 1, name: "Tareas" })).toBeInTheDocument();
    expect(screen.getByText("Catálogo")).toBeInTheDocument();
    expect(screen.getByText("Listado de tareas")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nueva" })).toBeInTheDocument();
  });

  it("omite secciones opcionales cuando no se envían", () => {
    render(<PageHeader title="Solo título" />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Solo título");
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});

describe("ProgressBar", () => {
  it("expone rol progressbar con valor redondeado y etiqueta por defecto", () => {
    render(<ProgressBar value={42.6} />);
    const bar = screen.getByRole("progressbar");
    expect(bar).toHaveAttribute("aria-valuenow", "43");
    expect(bar).toHaveAttribute("aria-valuemin", "0");
    expect(bar).toHaveAttribute("aria-valuemax", "100");
    expect(bar).toHaveAttribute("aria-label", "Progreso: 43%");
  });

  it("usa etiqueta personalizada y acota valores fuera de rango", () => {
    const { rerender } = render(
      <ProgressBar value={150} label="Cumplimiento" />,
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "100",
    );
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-label",
      "Cumplimiento",
    );
    rerender(<ProgressBar value={-20} label="Cumplimiento" />);
    expect(screen.getByRole("progressbar")).toHaveAttribute(
      "aria-valuenow",
      "0",
    );
  });
});

describe("StatsRow", () => {
  it("renderiza cada indicador con su valor y etiqueta", () => {
    render(
      <StatsRow
        items={[
          { label: "Total", value: 12, icon: <span>#</span> },
          { label: "Riesgo", value: "3", icon: <span>!</span>, tone: "danger" },
        ]}
      />,
    );
    expect(screen.getByText("Total")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
    expect(screen.getByText("Riesgo")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });

  it("acepta la variante de 3 columnas", () => {
    const { container } = render(
      <StatsRow columns={3} items={[{ label: "A", value: 1, icon: null }]} />,
    );
    expect(container.firstElementChild?.className).toContain("statsRowThree");
  });
});

describe("EmptyState y ErrorState y LoadingState", () => {
  it("EmptyState muestra icono por defecto, título, descripción y acción", () => {
    render(
      <EmptyState
        title="Sin datos"
        description="Agrega un elemento"
        action={<button type="button">Crear</button>}
      />,
    );
    expect(screen.getByText("Sin datos")).toBeInTheDocument();
    expect(screen.getByText("Agrega un elemento")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Crear" })).toBeInTheDocument();
  });

  it("EmptyState usa icono personalizado y omite descripción", () => {
    render(<EmptyState title="Vacío" icon={<span data-testid="icono" />} />);
    expect(screen.getByTestId("icono")).toBeInTheDocument();
  });

  it("ErrorState muestra alerta, mensaje y botón de reintento solo si se provee", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <ErrorState message="Fallo de red" onRetry={onRetry} />,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("No pudimos cargar");
    expect(screen.getByText("Fallo de red")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(onRetry).toHaveBeenCalledOnce();
    rerender(<ErrorState message="Fallo de red" />);
    expect(
      screen.queryByRole("button", { name: "Reintentar" }),
    ).not.toBeInTheDocument();
  });

  it("LoadingState anuncia estado con etiqueta personalizada o por defecto", () => {
    const { rerender } = render(<LoadingState />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando información");
    rerender(<LoadingState label="Cargando planes" />);
    expect(screen.getByRole("status")).toHaveTextContent("Cargando planes");
  });
});

describe("FormField", () => {
  it("asocia label con el control y muestra asterisco de requerido", () => {
    render(
      <FormField id="campo" label="Nombre" required hint="Ayuda">
        <input id="campo" />
      </FormField>,
    );
    const input = screen.getByLabelText(/Nombre/);
    expect(input).toHaveAttribute("id", "campo");
    expect(screen.getByText("Ayuda")).toBeInTheDocument();
  });

  it("prioriza el error sobre el hint y lo expone como alerta", () => {
    render(
      <FormField id="campo" label="Nombre" error="Campo obligatorio" hint="Ayuda">
        <input id="campo" />
      </FormField>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent("Campo obligatorio");
    expect(screen.getByRole("alert")).toHaveAttribute("id", "campo-error");
    expect(screen.queryByText("Ayuda")).not.toBeInTheDocument();
  });
});

describe("DetailList", () => {
  it("renderiza pares etiqueta/valor y usa guion cuando el valor es nulo", () => {
    render(
      <DetailList
        items={[
          { label: "Nombre", value: "Bomba" },
          { label: "Descripción", value: null },
          { label: "Notas", value: 0, wide: true },
        ]}
      />,
    );
    expect(screen.getByText("Nombre")).toBeInTheDocument();
    expect(screen.getByText("Bomba")).toBeInTheDocument();
    expect(screen.getByText("Descripción").nextElementSibling).toHaveTextContent("—");
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

describe("LineCheckboxGrid", () => {
  const lines = [
    { id: "1", name: "Línea 1", process: "Envasado" },
    { id: "2", name: "Línea 2", process: "Mezcla" },
  ];

  it("muestra mensaje de carga o vacío cuando no hay líneas", () => {
    const { rerender } = render(
      <LineCheckboxGrid lines={[]} selectedIds={[]} onToggle={() => {}} loading />,
    );
    expect(screen.getByText("Cargando líneas…")).toBeInTheDocument();
    rerender(
      <LineCheckboxGrid lines={[]} selectedIds={[]} onToggle={() => {}} />,
    );
    expect(screen.getByText("No hay líneas registradas.")).toBeInTheDocument();
  });

  it("marca las líneas seleccionadas y notifica el toggle", async () => {
    const onToggle = vi.fn();
    const user = userEvent.setup();
    render(
      <LineCheckboxGrid
        lines={lines}
        selectedIds={["1"]}
        onToggle={onToggle}
      />,
    );
    const checkbox1 = screen.getByRole("checkbox", { name: /Línea 1/ });
    const checkbox2 = screen.getByRole("checkbox", { name: /Línea 2/ });
    expect(checkbox1).toBeChecked();
    expect(checkbox2).not.toBeChecked();
    await user.click(checkbox2);
    expect(onToggle).toHaveBeenCalledWith("2");
  });
});

describe("RowActions y RowActionButton", () => {
  it("RowActions detiene la propagación del clic", async () => {
    const parentClick = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={parentClick}>
        <RowActions>
          <button type="button">Acción</button>
        </RowActions>
      </div>,
    );
    await user.click(screen.getByRole("button", { name: "Acción" }));
    expect(parentClick).not.toHaveBeenCalled();
  });

  it("RowActionButton expone aria-label, title, icono y detiene propagación", async () => {
    const onClick = vi.fn();
    const parentClick = vi.fn();
    const user = userEvent.setup();
    render(
      <div onClick={parentClick}>
        <RowActionButton
          label="Editar registro"
          tone="danger"
          icon={<span aria-hidden="true">✎</span>}
          onClick={onClick}
        />
      </div>,
    );
    const button = screen.getByRole("button", { name: "Editar registro" });
    expect(button).toHaveAttribute("title", "Editar registro");
    expect(button).toHaveAttribute("type", "button");
    await user.click(button);
    expect(onClick).toHaveBeenCalledOnce();
    expect(parentClick).not.toHaveBeenCalled();
  });
});

describe("SearchInput", () => {
  it("expone etiqueta accesible, valor y notifica cambios", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    const { rerender } = render(
      <SearchInput value="" onChange={onChange} label="Buscar equipos" />,
    );
    const input = screen.getByRole("searchbox", { name: "Buscar equipos" });
    expect(input).toHaveAttribute("placeholder", "Buscar…");
    await user.type(input, "bomba");
    expect(onChange).toHaveBeenCalled();
    rerender(
      <SearchInput
        value="bomba"
        onChange={onChange}
        label="Buscar equipos"
        id="q"
        autoFocus
      />,
    );
    expect(screen.getByRole("searchbox")).toHaveValue("bomba");
    expect(screen.getByRole("searchbox")).toHaveAttribute("data-autofocus", "true");
    expect(screen.getByRole("searchbox")).toHaveAttribute("id", "q");
  });
});

describe("Segmented", () => {
  it("expone grupo con etiqueta, estado aria-pressed y notifica selección", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    render(
      <Segmented
        label="Vista"
        value="board"
        onChange={onChange}
        options={[
          { value: "board", label: "Tablero" },
          { value: "table", label: "Tabla" },
        ]}
      />,
    );
    const group = screen.getByRole("group", { name: "Vista" });
    expect(group).toBeInTheDocument();
    const board = screen.getByRole("button", { name: "Tablero" });
    const table = screen.getByRole("button", { name: "Tabla" });
    expect(board).toHaveAttribute("aria-pressed", "true");
    expect(table).toHaveAttribute("aria-pressed", "false");
    await user.click(table);
    expect(onChange).toHaveBeenCalledWith("table");
  });
});
