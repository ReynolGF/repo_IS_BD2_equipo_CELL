import { beforeEach, describe, expect, it, vi } from "vitest";
import { useState } from "react";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { PlanCard } from "./presentation/components/PlanCard";
import { PlanBoard } from "./presentation/components/PlanBoard";
import { PlanTable } from "./presentation/components/PlanTable";
import { PlanHero } from "./presentation/components/PlanHero";
import { PlanParametersPanel } from "./presentation/components/PlanParametersPanel";
import { PlanTasksPanel } from "./presentation/components/PlanTasksPanel";
import { PlanReviewsPanel } from "./presentation/components/PlanReviewsPanel";
import { PlanAssignmentPanel } from "./presentation/components/PlanAssignmentPanel";
import { GeneratePlanModal } from "./presentation/components/GeneratePlanModal";
import { ValidatePlanModal } from "./presentation/components/ValidatePlanModal";
import { ReviewPlanModal } from "./presentation/components/ReviewPlanModal";
import { AssignPlanModal } from "./presentation/components/AssignPlanModal";
import { PlansPage, type PlansSearch } from "./presentation/pages/PlansPage";
import { PlanDetailPage } from "./presentation/pages/PlanDetailPage";
import { planUseCases } from "./composition";
import { taskUseCases } from "#/features/tasks/composition";
import { lineUseCases } from "#/features/lines/composition";
import { operatorUseCases } from "#/features/operators/composition";
import { renderWithProviders } from "#/test/render";
import { AppError } from "#/shared/errors/AppError";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import {
  makeLine,
  makeOperator,
  makePlan,
  makePlanTask,
  makeSession,
  makeTask,
  userForRole,
} from "#/test/factories";
import { PLAN_STATUS_ORDER } from "./domain/state/planWorkflow";
import type { Plan } from "./domain/entities/plan";

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

const planWithPending = () =>
  makePlan({
    id: "7",
    code: "PM-2026-007",
    lineId: "1",
    lineName: "Línea 1",
    status: "pendiente-revision",
    progress: 50,
    tasks: [
      makePlanTask({ taskId: "100", completed: true, result: "conforme" }),
      makePlanTask({
        taskId: "101",
        title: "Cambiar sello",
        completed: false,
        result: null,
      }),
    ],
    assignedOperators: [
      { id: "20", name: "Carlos", assignedAt: "2026-06-03T10:00:00.000Z" },
    ],
    reviews: [
      {
        id: "1",
        decision: "aprobar",
        reviewerName: "Jefe",
        observations: "Todo bien",
        createdAt: "2026-06-04T10:00:00.000Z",
      },
    ],
  });

describe("PlanCard", () => {
  it("renderiza datos del plan, avance, parámetros y operarios asignados", async () => {
    const plan = planWithPending();
    renderWithProviders(<PlanCard plan={plan} />, { path: "/plans" });
    const link = await screen.findByRole("link");
    expect(link).toHaveAttribute("href", `/plans/${plan.id}`);
    expect(screen.getByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("Laura Técnica")).toBeInTheDocument();
    expect(screen.getByText("1/2 tareas")).toBeInTheDocument();
    expect(screen.getAllByText("50%").length).toBeGreaterThan(0);
    expect(screen.getByText("50% prev.")).toBeInTheDocument();
    expect(screen.getByText("30% corr.")).toBeInTheDocument();
    expect(screen.getByText("20% pred.")).toBeInTheDocument();
    expect(screen.getByText(/80% cobertura/)).toBeInTheDocument();
    expect(screen.queryByText("Sin operario asignado")).not.toBeInTheDocument();
  });

  it("muestra Sin operario asignado cuando no hay asignaciones", async () => {
    renderWithProviders(
      <PlanCard plan={makePlan({ assignedOperators: [] })} />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Sin operario asignado")).toBeInTheDocument();
  });
});

describe("PlanBoard", () => {
  it("muestra todas las columnas, conteos y mensaje de columna vacía", async () => {
    const plans = [
      makePlan({ id: "1", code: "PM-2026-001", status: "borrador" }),
      makePlan({ id: "2", code: "PM-2026-002", status: "aprobado" }),
      makePlan({ id: "3", code: "PM-2026-003", status: "aprobado" }),
    ];
    renderWithProviders(
      <PlanBoard plans={plans} statuses={PLAN_STATUS_ORDER} statusFilter="" />,
      { path: "/plans" },
    );
    expect(await screen.findByRole("heading", { name: "Borrador" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Aprobado" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Completado" })).toBeInTheDocument();
    expect(screen.getByText("PM-2026-001")).toBeInTheDocument();
    expect(screen.getAllByText("PM-2026-002").length).toBe(1);
    expect(screen.getByText("PM-2026-003")).toBeInTheDocument();
    expect(screen.getAllByText("Sin planes en este estado.").length).toBeGreaterThan(0);
  });

  it("filtra columnas por statusFilter", async () => {
    renderWithProviders(
      <PlanBoard
        plans={[makePlan({ id: "2", code: "PM-2026-002", status: "aprobado" })]}
        statuses={PLAN_STATUS_ORDER}
        statusFilter="aprobado"
      />,
      { path: "/plans" },
    );
    expect(await screen.findByRole("heading", { name: "Aprobado" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Borrador" })).not.toBeInTheDocument();
  });
});

describe("PlanTable", () => {
  it("renderiza tabla con mezcla, cobertura y avance y notifica apertura de fila", async () => {
    const onOpen = vi.fn();
    const user = userEvent.setup();
    const plan = planWithPending();
    renderWithProviders(
      <PlanTable plans={[plan]} isFetching={false} onOpenPlan={onOpen} />,
      { path: "/plans" },
    );
    expect(
      await screen.findByRole("table", { name: /Planes de mantenimiento accesibles/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("50/30/20")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("Pendiente de revisión")).toBeInTheDocument();
    expect(screen.queryByLabelText("Actualizando planes")).not.toBeInTheDocument();
    await user.click(screen.getByText("PM-2026-007"));
    expect(onOpen).toHaveBeenCalledWith(plan);
  });

  it("muestra indicador de actualización cuando isFetching es true", async () => {
    renderWithProviders(
      <PlanTable plans={[planWithPending()]} isFetching onOpenPlan={() => {}} />,
      { path: "/plans" },
    );
    expect(await screen.findByLabelText("Actualizando planes")).toBeInTheDocument();
  });

  it("ordena por cada columna y alterna la dirección", async () => {
    const user = userEvent.setup();
    const plans = [
      makePlan({
        id: "7",
        code: "PM-2026-007",
        createdByName: "Laura",
        progress: 20,
        status: "borrador",
      }),
      makePlan({
        id: "8",
        code: "PM-2026-008",
        lineId: "2",
        lineName: "Línea 2",
        createdByName: "Pedro",
        progress: 80,
        status: "aprobado",
        parameters: {
          preventiveShare: 70,
          correctiveShare: 20,
          predictiveShare: 10,
          systemCoverage: 95,
          totalTasks: 3,
        },
      }),
    ];
    renderWithProviders(
      <PlanTable plans={plans} isFetching={false} onOpenPlan={() => {}} />,
      { path: "/plans" },
    );
    await screen.findByText("PM-2026-007");

    await user.click(screen.getByRole("button", { name: "Ordenar por Plan" }));
    expect(screen.getByRole("columnheader", { name: /Plan/ })).toHaveAttribute(
      "aria-sort",
      "ascending",
    );
    const ascendingRows = screen.getAllByRole("row").slice(1);
    expect(within(ascendingRows[0]!).getByText("PM-2026-007")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Ordenar por Plan" }));
    expect(screen.getByRole("columnheader", { name: /Plan/ })).toHaveAttribute(
      "aria-sort",
      "descending",
    );
    const descendingRows = screen.getAllByRole("row").slice(1);
    expect(within(descendingRows[0]!).getByText("PM-2026-008")).toBeInTheDocument();

    for (const header of [
      "Creador",
      "Creación",
      "Tareas",
      "Cobertura",
      "Avance",
      "Estado",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: new RegExp(header) }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("PlanHero, parámetros y tareas", () => {
  it("PlanHero muestra métricas y operarios según permiso", async () => {
    const plan = planWithPending();
    const { rerender } = renderWithProviders(
      <PlanHero plan={plan} completedTasks={1} canViewAssignments />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("Operarios")).toBeInTheDocument();
    expect(screen.getByText("Carlos")).toBeInTheDocument();
    rerender(<PlanHero plan={plan} completedTasks={1} canViewAssignments={false} />);
    expect(await screen.findByText("Línea 1")).toBeInTheDocument();
    expect(screen.queryByText("Operarios")).not.toBeInTheDocument();
  });

  it("PlanParametersPanel formatea proporciones, cobertura y total", async () => {
    renderWithProviders(<PlanParametersPanel plan={planWithPending()} />, {
      path: "/plans",
    });
    expect(await screen.findByText("Preventivo")).toBeInTheDocument();
    expect(screen.getAllByText("50%")).toHaveLength(1);
    expect(screen.getByText("30%")).toBeInTheDocument();
    expect(screen.getByText("20%")).toBeInTheDocument();
    expect(screen.getByText("80%")).toBeInTheDocument();
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("PlanTasksPanel muestra responsables solo con permiso y registra selección", async () => {
    const onSelectTask = vi.fn();
    const user = userEvent.setup();
    const plan = makePlan({
      assignedOperators: [
        { id: "20", name: "Carlos", assignedAt: "2026-06-03T10:00:00.000Z" },
      ],
      tasks: [
        makePlanTask({
          taskId: "100",
          title: "Tarea A",
          completed: true,
          result: "con-observaciones",
          completedAt: new Date(2026, 5, 15, 10).toISOString(),
        }),
        makePlanTask({
          taskId: "101",
          title: "Tarea B",
          completed: false,
        }),
      ],
    });
    const { rerender } = renderWithProviders(
      <PlanTasksPanel plan={plan} canViewAssignments onSelectTask={onSelectTask} />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Tarea A")).toBeInTheDocument();
    expect(screen.getByText("Responsables")).toBeInTheDocument();
    // El backend asigna el plan a sus operarios: todas las filas muestran los responsables del plan.
    expect(screen.getAllByText("Carlos").length).toBeGreaterThan(0);
    expect(screen.queryByText("Sin asignar")).not.toBeInTheDocument();
    expect(screen.getByText("Con observaciones")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    await user.click(screen.getByText("Tarea B"));
    expect(onSelectTask).toHaveBeenCalledWith("101");

    rerender(<PlanTasksPanel plan={plan} canViewAssignments={false} onSelectTask={onSelectTask} />);
    expect(await screen.findByText("Tarea A")).toBeInTheDocument();
    expect(screen.queryByText("Responsables")).not.toBeInTheDocument();
  });

  it("PlanTasksPanel muestra Sin asignar cuando el plan no tiene operarios", async () => {
    renderWithProviders(
      <PlanTasksPanel
        plan={makePlan({ assignedOperators: [] })}
        canViewAssignments
        onSelectTask={() => {}}
      />,
      { path: "/plans" },
    );
    expect((await screen.findAllByText("Sin asignar")).length).toBeGreaterThan(0);
  });

  it("PlanTasksPanel muestra mensaje vacío", async () => {
    renderWithProviders(
      <PlanTasksPanel
        plan={makePlan({ tasks: [] })}
        canViewAssignments={false}
        onSelectTask={() => {}}
      />,
      { path: "/plans" },
    );
    expect(await screen.findByText("El plan no contiene tareas.")).toBeInTheDocument();
  });

  it("PlanTasksPanel ordena por todas sus columnas y cubre tareas completadas sin resultado", async () => {
    const user = userEvent.setup();
    const plan = makePlan({
      tasks: [
        makePlanTask({
          taskId: "100",
          title: "Tarea Alfa",
          type: "preventive",
          criticality: "high",
          assigneeId: "20",
          assigneeName: "Carlos",
          completed: true,
          result: undefined,
          completedAt: new Date(2026, 5, 10, 9).toISOString(),
        }),
        makePlanTask({
          taskId: "101",
          title: "Tarea Beta",
          type: "corrective",
          criticality: "low",
          assigneeId: null,
          assigneeName: null,
          completed: false,
          result: undefined,
          completedAt: undefined,
        }),
      ],
    });
    renderWithProviders(
      <PlanTasksPanel plan={plan} canViewAssignments onSelectTask={() => {}} />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Completada")).toBeInTheDocument();
    expect(screen.getByText("Pendiente")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();

    for (const header of [
      "Tarea",
      "Tipo",
      "Criticidad",
      "Responsables",
      "Registro",
      "Fecha de registro",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: new RegExp(header) }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("PlanReviewsPanel", () => {
  const baseReview = {
    id: "1",
    decision: "aprobar" as const,
    reviewerName: "Jefe",
    observations: "Todo correcto",
    createdAt: "2026-06-04T10:00:00.000Z",
  };

  it("muestra mensaje sin revisiones", async () => {
    renderWithProviders(
      <PlanReviewsPanel reviews={[]} latestReview={undefined} planStatus="borrador" />,
      { path: "/plans" },
    );
    expect(
      await screen.findByText("Este plan aún no tiene revisión registrada."),
    ).toBeInTheDocument();
  });

  it("lista revisiones con decisión y observaciones", async () => {
    renderWithProviders(
      <PlanReviewsPanel
        reviews={[
          baseReview,
          {
            ...baseReview,
            id: "2",
            decision: "rechazar",
            reviewerName: "Jefe 2",
            observations: "Faltan equipos",
          },
        ]}
        latestReview={baseReview}
        planStatus="aprobado"
      />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Aprobó")).toBeInTheDocument();
    expect(screen.getByText("Todo correcto")).toBeInTheDocument();
    expect(screen.getByText("Jefe 2")).toBeInTheDocument();
    expect(screen.getByText("Faltan equipos")).toBeInTheDocument();
    expect(screen.queryByText(/requiere una nueva propuesta/)).not.toBeInTheDocument();
  });

  it("muestra llamada de atención cuando la última revisión rechazó y el plan está rechazado", async () => {
    const rejected = {
      ...baseReview,
      decision: "rechazar" as const,
      observations: "Ajustar",
    };
    renderWithProviders(
      <PlanReviewsPanel
        reviews={[rejected]}
        latestReview={rejected}
        planStatus="rechazado"
      />,
      { path: "/plans" },
    );
    expect(await screen.findByText(/requiere una nueva propuesta/)).toBeInTheDocument();
    expect(screen.getByText("Pidió ajustes")).toBeInTheDocument();
  });

  it("no muestra llamada si el plan no está rechazado", async () => {
    const rejected = { ...baseReview, decision: "rechazar" as const, observations: "Ajustar" };
    renderWithProviders(
      <PlanReviewsPanel
        reviews={[rejected]}
        latestReview={rejected}
        planStatus="pendiente-revision"
      />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Pidió ajustes")).toBeInTheDocument();
    expect(screen.queryByText(/requiere una nueva propuesta/)).not.toBeInTheDocument();
  });
});

describe("PlanAssignmentPanel", () => {
  it("muestra estado pendiente y oculta botón sin permiso", async () => {
    renderWithProviders(
      <PlanAssignmentPanel
        plan={makePlan({ assignedOperators: [] })}
        canAssignPlan={false}
        onAssign={() => {}}
      />,
      { path: "/plans" },
    );
    expect(
      await screen.findByText("Plan pendiente de asignación a operarios."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Asignar operarios" })).not.toBeInTheDocument();
  });

  it("lista operarios asignados y permite iniciar asignación", async () => {
    const onAssign = vi.fn();
    const user = userEvent.setup();
    const plan = makePlan({
      assignedOperators: [
        { id: "20", name: "Carlos", assignedAt: "2026-06-03T10:00:00.000Z" },
        { id: "21", name: "Diana", assignedAt: "2026-06-04T10:00:00.000Z" },
      ],
      tasks: [
        makePlanTask({ taskId: "1", assigneeId: "20" }),
        makePlanTask({ taskId: "2", assigneeId: "20" }),
        makePlanTask({ taskId: "3", assigneeId: "21" }),
      ],
    });
    renderWithProviders(
      <PlanAssignmentPanel plan={plan} canAssignPlan onAssign={onAssign} />,
      { path: "/plans" },
    );
    expect(await screen.findByText("Carlos")).toBeInTheDocument();
    expect(screen.getByText("Diana")).toBeInTheDocument();
    expect(screen.getAllByText("Asignado")).toHaveLength(2);
    await user.click(screen.getByRole("button", { name: "Asignar operarios" }));
    expect(onAssign).toHaveBeenCalledOnce();
  });
});

describe("GeneratePlanModal", () => {
  beforeEach(() => {
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([
      makeLine({ id: "1", name: "Línea 1", equipmentCount: 2 }),
      makeLine({ id: "2", name: "Línea 2", equipmentCount: 4 }),
    ]);
  });

  it("no renderiza cerrado y filtra líneas autorizadas para generar", async () => {
    const closed = renderWithProviders(
      <GeneratePlanModal open={false} onClose={() => {}} />,
      { path: "/plans" },
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
    closed.unmount();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderWithProviders(<GeneratePlanModal open onClose={() => {}} />, {
      path: "/plans",
    });
    expect(
      await screen.findByRole("dialog", { name: "Generar plan automático" }),
    ).toBeInTheDocument();
    expect(await screen.findByRole("option", { name: /Línea 1/ })).toBeInTheDocument();
    expect(screen.queryByRole("option", { name: /Línea 2/ })).not.toBeInTheDocument();
  });

  it("valida distribución y cobertura antes de llamar al servicio", async () => {
    const generateSpy = vi.spyOn(planUseCases, "generatePlan");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<GeneratePlanModal open onClose={() => {}} />, {
      path: "/plans",
    });
    await screen.findByRole("option", { name: /Línea 1/ });
    const preventive = screen.getByLabelText("Preventivo (%)");
    await user.clear(preventive);
    await user.type(preventive, "20");
    await user.click(screen.getByRole("button", { name: "Generar plan" }));
    expect(
      (await screen.findAllByText(/suman? 70%; debe estar entre 99% y 101%/)).length,
    ).toBeGreaterThan(0);
    expect(generateSpy).not.toHaveBeenCalled();

    await user.clear(preventive);
    await user.type(preventive, "50");
    const total = screen.getByLabelText(/Cantidad de tareas/);
    await user.clear(total);
    await user.type(total, "1");
    await user.click(screen.getByRole("button", { name: "Generar plan" }));
    expect(
      await screen.findByText("La cobertura no puede superar la cantidad total de tareas."),
    ).toBeInTheDocument();
    expect(generateSpy).not.toHaveBeenCalled();
  });

  it("genera plan válido, notifica, cierra y llama onCreated", async () => {
    const created = makePlan({ id: "9", code: "PM-2026-009" });
    const generateSpy = vi
      .spyOn(planUseCases, "generatePlan")
      .mockResolvedValue(created);
    const onClose = vi.fn();
    const onCreated = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <GeneratePlanModal open onClose={onClose} onCreated={onCreated} />,
      { path: "/plans" },
    );
    await screen.findByRole("option", { name: /Línea 1/ });
    await user.selectOptions(screen.getByLabelText(/Criticidad del plan/), "high");
    await user.click(screen.getByRole("button", { name: "Generar plan" }));
    await waitFor(() =>
      expect(generateSpy).toHaveBeenCalledWith({
        lineId: "1",
        criticality: "high",
        preventivePercentage: 50,
        correctivePercentage: 30,
        predictivePercentage: 20,
        systemCoverage: 2,
        totalTaskCount: 5,
      }),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Plan generado",
      tone: "success",
    });
    expect(onClose).toHaveBeenCalled();
    expect(onCreated).toHaveBeenCalledWith(created);
  });

  it("muestra error del servidor y mantiene abierto el modal", async () => {
    vi.spyOn(planUseCases, "generatePlan").mockRejectedValueOnce(
      new AppError("X", "No hay tareas suficientes"),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(<GeneratePlanModal open onClose={onClose} />, {
      path: "/plans",
    });
    await screen.findByRole("option", { name: /Línea 1/ });
    await user.click(screen.getByRole("button", { name: "Generar plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No hay tareas suficientes",
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("ValidatePlanModal", () => {
  it("valida plan en borrador y notifica éxito", async () => {
    const validateSpy = vi
      .spyOn(planUseCases, "validatePlan")
      .mockResolvedValue(makePlan());
    const onClose = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ValidatePlanModal
        open
        plan={makePlan({ id: "7", status: "borrador", lineId: "1" })}
        onClose={onClose}
      />,
      { path: "/plans" },
    );
    expect(await screen.findByRole("dialog", { name: "Validar plan" })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Observaciones/), "  Todo en orden  ");
    await user.click(screen.getByRole("button", { name: "Registrar validación" }));
    await waitFor(() =>
      expect(validateSpy).toHaveBeenCalledWith({
        planId: "7",
        observations: "Todo en orden",
      }),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe("Plan validado");
    expect(onClose).toHaveBeenCalled();
  });

  it("impide validar si el plan cambió de estado o la línea no está autorizada", async () => {
    const validateSpy = vi.spyOn(planUseCases, "validatePlan");
    useSessionStore.setState({
      session: makeSession({
        user: userForRole("technician", { validateLineIds: ["2"] }),
      }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ValidatePlanModal
        open
        plan={makePlan({ status: "borrador", lineId: "1" })}
        onClose={() => {}}
      />,
      { path: "/plans" },
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Registrar validación" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El plan ya no está en estado borrador o no tienes autorización para validarlo en esta línea.",
    );
    expect(validateSpy).not.toHaveBeenCalled();
  });

  it("muestra error del servidor al validar", async () => {
    vi.spyOn(planUseCases, "validatePlan").mockRejectedValueOnce(
      new AppError("X", "Fallo al validar"),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ValidatePlanModal
        open
        plan={makePlan({ status: "borrador", lineId: "1" })}
        onClose={() => {}}
      />,
      { path: "/plans" },
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Registrar validación" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Fallo al validar");
  });
});

describe("ReviewPlanModal", () => {
  it("aprueba un plan pendiente y notifica", async () => {
    const reviewSpy = vi
      .spyOn(planUseCases, "reviewPlan")
      .mockResolvedValue(makePlan());
    const onClose = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ReviewPlanModal open plan={planWithPending()} onClose={onClose} />,
      { path: "/plans" },
    );
    expect(await screen.findByRole("dialog", { name: "Revisar plan" })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Observaciones/), "Aprobado sin cambios");
    await user.click(screen.getByRole("button", { name: "Aprobar plan" }));
    await waitFor(() =>
      expect(reviewSpy).toHaveBeenCalledWith({
        planId: "7",
        decision: "aprobar",
        observations: "Aprobado sin cambios",
      }),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe("Plan aprobado");
    expect(onClose).toHaveBeenCalled();
  });

  it("exige criterios al pedir ajustes y los envía", async () => {
    const reviewSpy = vi
      .spyOn(planUseCases, "reviewPlan")
      .mockResolvedValue(makePlan());
    const onClose = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ReviewPlanModal open plan={planWithPending()} onClose={onClose} />,
      { path: "/plans" },
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: /Pedir ajustes/ }));
    const criteria = await screen.findByLabelText(/Criterios para el nuevo plan/);
    expect(criteria).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Pedir nuevo plan" }));
    expect(
      await screen.findByText(
        "Indica los criterios con los que debe elaborarse el plan nuevo.",
      ),
    ).toBeInTheDocument();
    expect(reviewSpy).not.toHaveBeenCalled();

    await user.type(criteria, "Cubrir 5 equipos");
    await user.type(screen.getByLabelText(/Observaciones/), "Faltó cobertura");
    await user.click(screen.getByRole("button", { name: "Pedir nuevo plan" }));
    await waitFor(() =>
      expect(reviewSpy).toHaveBeenCalledWith({
        planId: "7",
        decision: "rechazar",
        observations: "Faltó cobertura",
        newGenerationCriteria: "Cubrir 5 equipos",
      }),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe("Ajustes solicitados");
  });

  it("impide revisar sin permiso o con estado incorrecto", async () => {
    const reviewSpy = vi.spyOn(planUseCases, "reviewPlan");
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ReviewPlanModal open plan={planWithPending()} onClose={() => {}} />,
      { path: "/plans" },
    );
    await screen.findByRole("dialog");
    await user.click(screen.getByRole("button", { name: "Aprobar plan" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El plan ya no está pendiente de revisión.",
    );
    expect(reviewSpy).not.toHaveBeenCalled();
  });
});

describe("AssignPlanModal", () => {
  beforeEach(() => {
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue([
      makeOperator({ id: "20", name: "Carlos", lineIds: ["1"], lineNames: ["Línea 1"] }),
      makeOperator({ id: "21", name: "Diana", lineIds: ["1"], lineNames: ["Línea 1"] }),
      makeOperator({ id: "22", name: "Elena", lineIds: ["2"], lineNames: ["Línea 2"] }),
      makeOperator({
        id: "23",
        name: "Inactivo",
        lineIds: ["1"],
        lineNames: ["Línea 1"],
        isActive: false,
      }),
    ]);
  });

  it("filtra operarios compatibles, muestra incompatibles y asigna a los seleccionados", async () => {
    const assignSpy = vi
      .spyOn(planUseCases, "assignPlan")
      .mockResolvedValue(makePlan());
    const onClose = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <AssignPlanModal
        open
        plan={makePlan({ id: "7", status: "aprobado", lineId: "1" })}
        onClose={onClose}
      />,
      { path: "/plans" },
    );
    expect(
      await screen.findByRole("dialog", { name: "Asignar plan a operarios" }),
    ).toBeInTheDocument();
    const carlos = await screen.findByRole("checkbox", { name: /Carlos/ });
    expect(screen.getByRole("checkbox", { name: /Diana/ })).toBeInTheDocument();
    expect(screen.queryByRole("checkbox", { name: /Elena/ })).not.toBeInTheDocument();
    // Los operarios inactivos no se ofrecen (el backend los rechazaría).
    expect(screen.queryByRole("checkbox", { name: /Inactivo/ })).not.toBeInTheDocument();
    expect(screen.getByText(/1 operarios de otras líneas no disponibles/)).toBeInTheDocument();
    const submit = screen.getByRole("button", { name: "Asignar a —" });
    expect(submit).toBeDisabled();

    await user.click(carlos);
    expect(screen.getByRole("button", { name: "Asignar a 1" })).toBeEnabled();
    await user.click(screen.getByRole("checkbox", { name: /Diana/ }));
    await user.click(screen.getByRole("button", { name: "Asignar a 2" }));
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    await waitFor(() => expect(assignSpy).toHaveBeenCalledTimes(2));
    expect(assignSpy).toHaveBeenNthCalledWith(1, {
      planId: "7",
      operatorId: "20",
      assignmentDate: today,
    });
    expect(assignSpy).toHaveBeenNthCalledWith(2, {
      planId: "7",
      operatorId: "21",
      assignmentDate: today,
    });
    expect(useToastStore.getState().toasts[0]?.title).toBe("Plan asignado");
    expect(onClose).toHaveBeenCalled();
  });

  it("muestra mensaje si no hay operarios compatibles", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <AssignPlanModal
        open
        plan={makePlan({ id: "7", status: "aprobado", lineId: "9" })}
        onClose={() => {}}
      />,
      { path: "/plans" },
    );
    expect(
      await screen.findByText("No hay operarios asignados a esta línea."),
    ).toBeInTheDocument();
  });

  it("muestra error si falla la asignación y no cierra", async () => {
    vi.spyOn(planUseCases, "assignPlan")
      .mockResolvedValueOnce(makePlan())
      .mockRejectedValueOnce(new AppError("X", "Operario ya asignado"));
    const onClose = vi.fn();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <AssignPlanModal
        open
        plan={makePlan({ id: "7", status: "aprobado", lineId: "1" })}
        onClose={onClose}
      />,
      { path: "/plans" },
    );
    await user.click(await screen.findByRole("checkbox", { name: /Carlos/ }));
    await user.click(screen.getByRole("checkbox", { name: /Diana/ }));
    await user.click(screen.getByRole("button", { name: "Asignar a 2" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Operario ya asignado",
    );
    expect(onClose).not.toHaveBeenCalled();
  });

  it("permite asignar desde el estado visual asignado y bloquea estados no asignables", async () => {
    const assignSpy = vi
      .spyOn(planUseCases, "assignPlan")
      .mockResolvedValue(makePlan());
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    const first = renderWithProviders(
      <AssignPlanModal
        open
        plan={makePlan({ id: "7", status: "asignado", lineId: "1" })}
        onClose={() => {}}
      />,
      { path: "/plans" },
    );
    await user.click(await screen.findByRole("checkbox", { name: /Carlos/ }));
    await user.click(screen.getByRole("button", { name: "Asignar a 1" }));
    await waitFor(() => expect(assignSpy).toHaveBeenCalledTimes(1));
    first.unmount();
    assignSpy.mockClear();

    renderWithProviders(
      <AssignPlanModal
        open
        plan={makePlan({ id: "7", status: "pendiente-revision", lineId: "1" })}
        onClose={() => {}}
      />,
      { path: "/plans" },
    );
    await user.click(await screen.findByRole("checkbox", { name: /Carlos/ }));
    await user.click(screen.getByRole("button", { name: "Asignar a 1" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "El plan ya no está aprobado o en ejecución para asignación.",
    );
    expect(assignSpy).not.toHaveBeenCalled();
  });
});

describe("PlansPage", () => {
  const plans = [
    makePlan({
      id: "7",
      code: "PM-2026-007",
      lineId: "1",
      lineName: "Línea 1",
      status: "aprobado",
      createdByName: "Laura",
    }),
    makePlan({
      id: "8",
      code: "PM-2026-008",
      lineId: "2",
      lineName: "Línea 2",
      status: "borrador",
      createdByName: "Pedro",
    }),
  ];
  const baseSearch = { view: "board" as const, q: "", status: "", line: "" };

  it("carga planes, filtra por búsqueda y muestra estado vacío con limpieza", async () => {
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue(plans);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    function Harness() {
      const [search, setSearch] = useState<PlansSearch>(baseSearch);
      return (
        <PlansPage
          search={search}
          onSearchChange={(patch) => {
            onSearchChange(patch);
            setSearch((current) => ({ ...current, ...patch }));
          }}
        />
      );
    }
    renderWithProviders(<Harness />, { path: "/plans" });
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("2 de 2 planes")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Generar plan" })).toBeInTheDocument();

    await user.type(
      screen.getByRole("searchbox", { name: /Buscar planes/ }),
      "PM-2026-008",
    );
    expect(onSearchChange).toHaveBeenLastCalledWith({ q: "PM-2026-008" });
    expect(screen.getByText("1 de 2 planes")).toBeInTheDocument();
    expect(screen.getByText("PM-2026-008")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Filtrar por estado"), "aprobado");
    expect(onSearchChange).toHaveBeenLastCalledWith({ status: "aprobado" });
    expect(await screen.findByText("Sin resultados")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Limpiar filtros" }));
    expect(onSearchChange).toHaveBeenLastCalledWith({
      q: "",
      status: "",
      line: "",
    });
    expect(await screen.findByText("2 de 2 planes")).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Filtrar por línea"), "2");
    expect(onSearchChange).toHaveBeenLastCalledWith({ line: "2" });
    await user.click(screen.getByRole("button", { name: "Tabla" }));
    expect(onSearchChange).toHaveBeenLastCalledWith({ view: "table" });
    expect(
      await screen.findByRole("table", { name: /Planes de mantenimiento accesibles/ }),
    ).toBeInTheDocument();
  });

  it("filtra planes según los criterios recibidos y renderiza vista tabla", async () => {
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue(plans);
    const { router } = renderWithProviders(
      <PlansPage
        search={{ view: "table", q: "PM-2026-007", status: "aprobado", line: "1" }}
        onSearchChange={() => {}}
      />,
      { path: "/plans" },
    );
    expect(
      await screen.findByRole("table", { name: /Planes de mantenimiento accesibles/ }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 de 2 planes")).toBeInTheDocument();
    expect(screen.getByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.queryByText("PM-2026-008")).not.toBeInTheDocument();
    await userEvent.setup().click(screen.getByText("PM-2026-007"));
    await waitFor(() => expect(router.state.location.pathname).toBe("/plans/7"));
  });

  it("muestra error de carga y reintenta", async () => {
    vi.spyOn(planUseCases, "getPlans")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(plans);
    const user = userEvent.setup();
    renderWithProviders(
      <PlansPage search={baseSearch} onSearchChange={() => {}} />,
      { path: "/plans" },
    );
    expect(
      await screen.findByText(
        "No fue posible recuperar los planes. Revisa la conexión e inténtalo de nuevo.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
  });

  it("abre el modal de generación desde el botón cuando hay permiso", async () => {
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue(plans);
    vi.spyOn(lineUseCases, "getLines").mockResolvedValue([makeLine()]);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <PlansPage search={baseSearch} onSearchChange={() => {}} />,
      { path: "/plans" },
    );
    await user.click(await screen.findByRole("button", { name: "Generar plan" }));
    expect(
      await screen.findByRole("dialog", { name: "Generar plan automático" }),
    ).toBeInTheDocument();
  });

  it("oculta el botón de generar sin permiso", async () => {
    vi.spyOn(planUseCases, "getPlans").mockResolvedValue(plans);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    renderWithProviders(
      <PlansPage search={baseSearch} onSearchChange={() => {}} />,
      { path: "/plans" },
    );
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Generar plan" })).not.toBeInTheDocument();
  });
});

describe("PlanDetailPage", () => {
  it("muestra carga, luego contenido y acciones según rol/estado", async () => {
    let resolve!: (value: Plan) => void;
    const getPlanSpy = vi.spyOn(planUseCases, "getPlan").mockImplementation(
      () => new Promise((res) => (resolve = res)),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    renderWithProviders(<PlanDetailPage planId="7" />, { path: "/plans/7" });
    expect(await screen.findByText("Cargando detalle del plan…")).toBeInTheDocument();
    resolve(makePlan({ id: "7", status: "borrador", lineId: "1" }));
    expect(await screen.findByRole("button", { name: "Validar plan" })).toBeInTheDocument();
    expect((await screen.findAllByText(/PM-2026-007/)).length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: "Revisar plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Asignar plan" })).not.toBeInTheDocument();
    expect(screen.queryByText("Asignación")).not.toBeInTheDocument();
    expect(screen.queryByText("Operarios")).not.toBeInTheDocument();
    expect(getPlanSpy).toHaveBeenCalledWith("7");
  });

  it("muestra error, permite reintentar y volver al listado", async () => {
    vi.spyOn(planUseCases, "getPlan")
      .mockRejectedValueOnce(new AppError("X", "No existe"))
      .mockResolvedValueOnce(makePlan());
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<PlanDetailPage planId="7" />, { path: "/plans/7" });
    expect(
      await screen.findByText(
        "El plan no existe o no tienes acceso a su línea. Verifica el enlace o vuelve al listado.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Volver a planes" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect((await screen.findAllByText(/PM-2026-007/)).length).toBeGreaterThan(0);
  });

  it("como jefe en revisión muestra acciones de revisión y panel de asignación sin poder asignar", async () => {
    vi.spyOn(planUseCases, "getPlan").mockResolvedValue(planWithPending());
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<PlanDetailPage planId="7" />, { path: "/plans/7" });
    expect(await screen.findByRole("button", { name: "Revisar plan" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Validar plan" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Asignar plan" })).not.toBeInTheDocument();
    expect(screen.getByText("Asignación")).toBeInTheDocument();
    expect(screen.getByText("Operarios")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Asignar operarios" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Revisar plan" }));
    expect(
      await screen.findByRole("dialog", { name: "Revisar plan" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("como técnico abre y cierra el modal de validación del plan", async () => {
    vi.spyOn(planUseCases, "getPlan").mockResolvedValue(
      makePlan({ id: "7", status: "borrador", lineId: "1" }),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<PlanDetailPage planId="7" />, { path: "/plans/7" });
    await user.click(
      await screen.findByRole("button", { name: "Validar plan" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Validar plan" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("como admin con plan aprobado permite abrir asignación y detalle de tarea", async () => {
    const plan = makePlan({
      id: "7",
      status: "aprobado",
      lineId: "1",
      tasks: [makePlanTask({ taskId: "100", title: "Revisar rodamientos" })],
    });
    vi.spyOn(planUseCases, "getPlan").mockResolvedValue(plan);
    vi.spyOn(taskUseCases, "getTask").mockResolvedValue(makeTask());
    vi.spyOn(operatorUseCases, "getOperators").mockResolvedValue([]);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(<PlanDetailPage planId="7" />, { path: "/plans/7" });
    expect(await screen.findByRole("button", { name: "Asignar plan" })).toBeInTheDocument();
    expect(screen.getByText("Asignación")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Asignar operarios" })).toBeInTheDocument();

    await user.click(screen.getByText("Revisar rodamientos"));
    expect(
      await screen.findByRole("dialog", { name: "Detalle de la tarea" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));

    await user.click(screen.getByRole("button", { name: "Asignar plan" }));
    expect(
      await screen.findByRole("dialog", { name: "Asignar plan a operarios" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancelar" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });
});
