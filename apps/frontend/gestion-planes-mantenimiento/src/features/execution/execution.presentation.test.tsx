import { beforeEach, describe, expect, it, vi } from "vitest";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ActiveReinspectionsPanel } from "./presentation/components/ActiveReinspectionsPanel";
import { ExecutionOverviewTable } from "./presentation/components/ExecutionOverviewTable";
import { ExecutionPlanList } from "./presentation/components/ExecutionPlanList";
import { InterventionForm } from "./presentation/components/InterventionForm";
import { OperatorOverviewPanel } from "./presentation/components/OperatorOverviewPanel";
import { PlanInterventionsPanel } from "./presentation/components/PlanInterventionsPanel";
import { ReinspectionDetailModal } from "./presentation/components/ReinspectionDetailModal";
import { ResolveReinspectionModal } from "./presentation/components/ResolveReinspectionModal";
import { ExecutionPage } from "./presentation/pages/ExecutionPage";
import { ReinspectionsPage } from "./presentation/pages/ReinspectionsPage";
import { ExecutionProvider } from "./presentation/state/ExecutionProvider";
import {
  useExecutionDispatch,
  useExecutionState,
} from "./presentation/state/executionContext";
import {
  EXECUTION_STATUS_META,
  REINSPECTION_STATUS_META,
  reinspectionTone,
} from "./presentation/utils/executionLabels";
import { executionUseCases } from "./composition";
import { renderHookWithQuery, renderWithProviders } from "#/test/render";
import { renderHook } from "@testing-library/react";
import { useSessionStore } from "#/features/auth/presentation/store/sessionStore";
import { useToastStore } from "#/app/state/toastStore";
import { AppError } from "#/shared/errors/AppError";
import {
  makeExecutionPlan,
  makeExecutionTask,
  makeIntervention,
  makeReinspection,
  makeSession,
  userForRole,
} from "#/test/factories";

beforeEach(() => {
  useSessionStore.setState({ session: null });
  useToastStore.setState({ toasts: [] });
});

describe("etiquetas de ejecución", () => {
  it("define etiquetas y tonos por estado de plan y reinspección", () => {
    expect(EXECUTION_STATUS_META.asignado).toEqual({
      label: "Asignado",
      tone: "info",
    });
    expect(EXECUTION_STATUS_META["en-ejecucion"]).toEqual({
      label: "En ejecución",
      tone: "primary",
    });
    expect(EXECUTION_STATUS_META.completado).toEqual({
      label: "Completado",
      tone: "success",
    });
    expect(REINSPECTION_STATUS_META.pendiente.tone).toBe("warning");
    expect(REINSPECTION_STATUS_META.atendida.tone).toBe("info");
    expect(REINSPECTION_STATUS_META.cerrada.tone).toBe("success");
    expect(reinspectionTone("pendiente")).toBe("warning");
    expect(reinspectionTone("atendida")).toBe("info");
    expect(reinspectionTone("cerrada")).toBe("success");
  });
});

describe("ActiveReinspectionsPanel", () => {
  const plans = [
    makeExecutionPlan({
      id: "7",
      code: "PM-2026-007",
      reinspections: [
        makeReinspection({ id: "1", reason: "Motivo visible" }),
        makeReinspection({
          id: "2",
          reason: "Con apoyo",
          supportTechnicianName: "Apoyo",
        }),
        makeReinspection({
          id: "3",
          reason: "Cerrada",
          status: "cerrada",
        }),
        makeReinspection({
          id: "4",
          reason: "Atendida con resultado",
          status: "atendida",
          result: "Correcto",
        }),
      ],
    }),
  ];

  it("muestra solo reinspecciones abiertas y permite resolver las propias o sin apoyo", async () => {
    const onResolve = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ActiveReinspectionsPanel
        plans={plans}
        canResolveReinspection
        userName="Técnico"
        onResolve={onResolve}
      />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Motivo visible")).toBeInTheDocument();
    expect(screen.getByText("Con apoyo")).toBeInTheDocument();
    expect(screen.queryByText("Cerrada")).not.toBeInTheDocument();
    expect(screen.getByText("Atendida con resultado")).toBeInTheDocument();
    expect(screen.getByText("Resultado: Correcto")).toBeInTheDocument();
    const buttons = screen.getAllByRole("button", { name: "Registrar resultado" });
    expect(buttons).toHaveLength(1);
    await user.click(buttons[0]!);
    expect(onResolve).toHaveBeenCalledWith(
      plans[0],
      expect.objectContaining({ id: "1" }),
    );
  });

  it("muestra botón si el apoyo coincide con el usuario", async () => {
    const onResolve = vi.fn();
    renderWithProviders(
      <ActiveReinspectionsPanel
        plans={plans}
        canResolveReinspection
        userName="Apoyo"
        onResolve={onResolve}
      />,
      { path: "/execution" },
    );
    expect(
      await screen.findAllByRole("button", { name: "Registrar resultado" }),
    ).toHaveLength(2);
  });

  it("oculta botones sin permiso y muestra mensaje sin pendientes", async () => {
    const plansNoOpen = [
      makeExecutionPlan({
        reinspections: [makeReinspection({ status: "cerrada" })],
      }),
    ];
    renderWithProviders(
      <ActiveReinspectionsPanel
        plans={plansNoOpen}
        canResolveReinspection={false}
        userName="Técnico"
        onResolve={() => {}}
      />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText("No hay reinspecciones pendientes."),
    ).toBeInTheDocument();
  });
});

describe("ExecutionOverviewTable", () => {
  const plans = [
    makeExecutionPlan({
      id: "7",
      code: "PM-2026-007",
      status: "en-ejecucion",
      progress: 50,
      operators: ["Carlos", "Diana"],
      tasks: [
        makeExecutionTask({ id: "1", completed: true }),
        makeExecutionTask({ id: "2", completed: false }),
      ],
      reinspections: [makeReinspection()],
    }),
    makeExecutionPlan({
      id: "8",
      code: "PM-2026-008",
      status: "completado",
      progress: 100,
      operators: ["Elena"],
      tasks: [makeExecutionTask({ id: "3", completed: true })],
    }),
  ];

  it("muestra operarios, tareas, avance, estado y reinspecciones", async () => {
    renderWithProviders(
      <ExecutionOverviewTable
        plans={plans}
        canViewOperators
        canClosePlans={false}
        isCompleting={false}
        onComplete={() => {}}
        onOpenPlan={() => {}}
      />,
      { path: "/execution" },
    );
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("Operarios")).toBeInTheDocument();
    expect(screen.getByText(/Carlos, Diana/)).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("50%")).toBeInTheDocument();
    expect(screen.getByText("En ejecución")).toBeInTheDocument();
    expect(screen.getByText("1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cerrar plan" })).not.toBeInTheDocument();
  });

  it("permite cerrar plan en ejecución cuando hay permiso y notifica apertura", async () => {
    const onComplete = vi.fn();
    const onOpenPlan = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionOverviewTable
        plans={plans}
        canViewOperators={false}
        canClosePlans
        isCompleting={false}
        onComplete={onComplete}
        onOpenPlan={onOpenPlan}
      />,
      { path: "/execution" },
    );
    await screen.findByText("PM-2026-007");
    expect(screen.queryByText("Operarios")).not.toBeInTheDocument();
    const closeButtons = screen.getAllByRole("button", { name: "Cerrar plan" });
    expect(closeButtons).toHaveLength(1);
    await user.click(closeButtons[0]!);
    expect(onComplete).toHaveBeenCalledWith(plans[0]);
    expect(onOpenPlan).not.toHaveBeenCalled();
    await user.click(screen.getByText("PM-2026-008"));
    expect(onOpenPlan).toHaveBeenCalledWith(plans[1]);
  });

  it("deshabilita cierre mientras se completa", async () => {
    renderWithProviders(
      <ExecutionOverviewTable
        plans={plans}
        canViewOperators={false}
        canClosePlans
        isCompleting
        onComplete={() => {}}
        onOpenPlan={() => {}}
      />,
      { path: "/execution" },
    );
    expect(
      await screen.findByRole("button", { name: "Cerrar plan" }),
    ).toBeDisabled();
  });

  it("ordena por plan, operarios, avance, estado y reinspecciones", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionOverviewTable
        plans={plans}
        canViewOperators
        canClosePlans={false}
        isCompleting={false}
        onComplete={() => {}}
        onOpenPlan={() => {}}
      />,
      { path: "/execution" },
    );
    await screen.findByText("PM-2026-007");
    for (const header of [
      "Plan",
      "Operarios",
      "Avance",
      "Estado",
      "Reinspecciones",
    ]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("OperatorOverviewPanel", () => {
  it("muestra grupos de planes, líneas y notifica selección", async () => {
    const onSelectPlan = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <OperatorOverviewPanel
        plans={[
          {
            line: { id: "1", name: "Línea 1", process: "Envasado" },
            plans: [
              {
                assignmentDate: "2026-06-02",
                plan: {
                  id: "7",
                  code: "PM-2026-007",
                  lineId: "1",
                  lineName: "Línea 1",
                  status: "asignado",
                  createdAt: new Date(),
                },
              },
            ],
          },
        ]}
        lines={[{ id: "1", name: "Línea 1", process: "Envasado" }]}
        onSelectPlan={onSelectPlan}
      />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Mis líneas y planes asignados")).toBeInTheDocument();
    expect(screen.getByText("Línea 1")).toBeInTheDocument();
    expect(screen.getByText("Envasado")).toBeInTheDocument();
    expect(screen.getByText(/Líneas: Línea 1/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /PM-2026-007/ }));
    expect(onSelectPlan).toHaveBeenCalledWith("7");
  });

  it("muestra mensaje sin planes asignados", async () => {
    renderWithProviders(
      <OperatorOverviewPanel plans={[]} lines={[]} onSelectPlan={() => {}} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText("No tienes planes asignados en este momento."),
    ).toBeInTheDocument();
  });
});

describe("InterventionForm", () => {
  const plan = makeExecutionPlan({ status: "en-ejecucion" });

  it("muestra solo lectura cuando la tarea ya está conforme", async () => {
    const task = makeExecutionTask({
      completed: true,
      result: "conforme",
      notes: "Todo bien",
      completedAt: new Date(2026, 5, 15, 10),
    });
    renderWithProviders(
      <InterventionForm plan={plan} task={task} />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Todo bien")).toBeInTheDocument();
    expect(
      screen.getByText("La tarea ya tiene una intervención conforme registrada."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar intervención" })).not.toBeInTheDocument();
    expect(screen.getByText("Conforme")).toBeInTheDocument();
  });

  it("muestra solo lectura del plan completado con notas por defecto y formulario si hay observaciones", async () => {
    const completedPlan = makeExecutionPlan({ status: "completado" });
    const completedTask = makeExecutionTask({ completed: true, result: "con-observaciones" });
    const { unmount } = renderWithProviders(
      <InterventionForm plan={completedPlan} task={completedTask} />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Sin notas registradas.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar intervención" })).not.toBeInTheDocument();
    unmount();

    renderWithProviders(
      <InterventionForm plan={plan} task={completedTask} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText(
        "Esta tarea tiene una intervención previa. Puedes registrar una nueva intervención para actualizar el resultado.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar intervención" })).toBeInTheDocument();
  });

  it("valida notas obligatorias y registra una intervención válida", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const recordSpy = vi
      .spyOn(executionUseCases, "recordIntervention")
      .mockResolvedValue(undefined);
    const onRecorded = vi.fn();
    const user = userEvent.setup();
    const task = makeExecutionTask({ id: "100", title: "Revisar rodamientos" });
    renderWithProviders(
      <InterventionForm plan={plan} task={task} onRecorded={onRecorded} />,
      { path: "/execution" },
    );
    const submit = await screen.findByRole("button", { name: "Guardar intervención" });
    await user.click(submit);
    expect(
      await screen.findByText("Las notas de ejecución son obligatorias."),
    ).toBeInTheDocument();
    expect(recordSpy).not.toHaveBeenCalled();

    const observationButton = screen.getByRole("button", {
      name: /Con observaciones/,
    });
    await user.click(observationButton);
    expect(observationButton).toHaveAttribute("aria-pressed", "true");
    const notes = screen.getByLabelText(/Notas de ejecución/);
    await user.type(notes, "  Fuga detectada  ");
    await user.click(submit);
    await waitFor(() =>
      expect(recordSpy).toHaveBeenCalledWith(
        expect.objectContaining({ role: "operator" }),
        {
          planId: plan.id,
          taskId: "100",
          result: "con-observaciones",
          notes: "Fuga detectada",
        },
      ),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Intervención registrada",
      tone: "success",
    });
    expect(onRecorded).toHaveBeenCalled();
    expect(notes).toHaveValue("");
    expect(observationButton).toHaveAttribute("aria-pressed", "false");
  });

  it("muestra error del servidor conservando los datos", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    vi.spyOn(executionUseCases, "recordIntervention").mockRejectedValueOnce(
      new AppError("X", "Plan cerrado"),
    );
    const onRecorded = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <InterventionForm plan={plan} task={makeExecutionTask()} onRecorded={onRecorded} />,
      { path: "/execution" },
    );
    const notes = await screen.findByLabelText(/Notas de ejecución/);
    await user.type(notes, "Notas");
    await user.click(screen.getByRole("button", { name: "Guardar intervención" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Plan cerrado");
    expect(notes).toHaveValue("Notas");
    expect(onRecorded).not.toHaveBeenCalled();
  });
});

describe("ExecutionPlanList", () => {
  const plans = [
    makeExecutionPlan({
      id: "7",
      code: "PM-2026-007",
      status: "en-ejecucion",
      tasks: [
        makeExecutionTask({ id: "100", title: "Revisar rodamientos" }),
        makeExecutionTask({ id: "101", title: "Cambiar sello" }),
      ],
      reinspections: [makeReinspection({ reason: "Revisar de nuevo" })],
    }),
    makeExecutionPlan({ id: "8", code: "PM-2026-008", status: "completado" }),
  ];

  it("selecciona plan y tarea, muestra formulario y reinspiraciones", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue([]);
    const onSelectPlan = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionProvider>
        <ExecutionPlanList
          plans={plans}
          selectedPlan={plans[0]}
          onSelectPlan={onSelectPlan}
        />
      </ExecutionProvider>,
      { path: "/execution" },
    );
    expect(await screen.findByText("Selecciona una tarea para registrar la intervención.")).toBeInTheDocument();
    expect(screen.getByText("Revisar de nuevo")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /PM-2026-008/ }));
    expect(onSelectPlan).toHaveBeenCalledWith("8");

    await user.click(screen.getByRole("button", { name: /Revisar rodamientos/ }));
    expect(await screen.findByRole("heading", { name: "Revisar rodamientos" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Guardar intervención" })).toBeInTheDocument();
    expect(await screen.findByText("Sin intervenciones registradas")).toBeInTheDocument();
  });

  it("muestra banner de plan completado y avanza a la siguiente tarea tras registrar", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const recordSpy = vi
      .spyOn(executionUseCases, "recordIntervention")
      .mockResolvedValue(undefined);
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue([]);
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(
      <ExecutionProvider>
        <ExecutionPlanList plans={plans} selectedPlan={plans[1]} onSelectPlan={() => {}} />
      </ExecutionProvider>,
      { path: "/execution" },
    );
    expect(await screen.findByText("Plan completado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Guardar intervención" })).not.toBeInTheDocument();
    unmount();

    renderWithProviders(
      <ExecutionProvider>
        <ExecutionPlanList plans={plans} selectedPlan={plans[0]} onSelectPlan={() => {}} />
      </ExecutionProvider>,
      { path: "/execution" },
    );
    await screen.findByText("Tareas del plan");
    await user.click(screen.getByRole("button", { name: /Revisar rodamientos/ }));
    await user.type(await screen.findByLabelText(/Notas de ejecución/), "Cambio realizado");
    await user.click(screen.getByRole("button", { name: "Guardar intervención" }));
    await waitFor(() => expect(recordSpy).toHaveBeenCalled());
    expect(
      await screen.findByRole("heading", { name: "Cambiar sello" }),
    ).toBeInTheDocument();
  });
});

describe("PlanInterventionsPanel y modal de reinspección", () => {
  const interventions = [
    makeIntervention({
      id: "300",
      taskTitle: "Revisar rodamientos",
      operatorId: "20",
      operatorName: "Operario Turno",
      notes: "Sin novedades",
    }),
    makeIntervention({
      id: "301",
      taskTitle: "Cambiar sello",
      operatorId: "21",
      operatorName: "Diana",
      result: "con-observaciones",
    }),
  ];

  it("muestra carga, error con reintento y estado vacío", async () => {
    const spy = vi
      .spyOn(executionUseCases, "listPlanInterventions")
      .mockRejectedValueOnce(new AppError("X", "Fallo"));
    const user = userEvent.setup();
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <PlanInterventionsPanel planId="7" planCode="PM-2026-007" />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText("No fue posible cargar el historial de intervenciones."),
    ).toBeInTheDocument();
    spy.mockResolvedValueOnce([]);
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(
      await screen.findByText("Sin intervenciones registradas"),
    ).toBeInTheDocument();
  });

  it("como operario permite solicitar reinspección solo de sus intervenciones", async () => {
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue(interventions);
    vi.spyOn(executionUseCases, "getSupportTechnicians").mockResolvedValue([
      { id: "10", name: "Laura" },
    ]);
    const requestSpy = vi
      .spyOn(executionUseCases, "requestInterventionReinspection")
      .mockResolvedValue(makeReinspection({ id: "600" }));
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <PlanInterventionsPanel planId="7" planCode="PM-2026-007" allowReinspectionRequest />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByText("Cambiar sello")).toBeInTheDocument();
    expect(screen.getByText("Con observaciones")).toBeInTheDocument();
    const requestButtons = screen.getAllByRole("button", {
      name: "Solicitar reinspección",
    });
    expect(requestButtons).toHaveLength(1);
    await user.click(requestButtons[0]!);
    expect(
      await screen.findByRole("dialog", {
        name: "Solicitar reinspección de la intervención",
      }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));
    expect(
      await screen.findByText("El motivo debe tener al menos 8 caracteres."),
    ).toBeInTheDocument();
    expect(requestSpy).not.toHaveBeenCalled();

    const reason = screen.getByLabelText(/Motivo/);
    await user.type(reason, "  Requiere nueva inspección  ");
    await user.selectOptions(screen.getByLabelText(/Técnico de apoyo/), "10");
    await user.click(screen.getByRole("button", { name: "Enviar solicitud" }));
    await waitFor(() =>
      expect(requestSpy).toHaveBeenCalledWith(
        expect.objectContaining({ role: "operator" }),
        {
          interventionId: "300",
          reason: "Requiere nueva inspección",
          supportTechnicianId: "10",
        },
      ),
    );
    expect(useToastStore.getState().toasts[0]?.title).toBe(
      "Reinspección solicitada",
    );
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("oculta solicitud sin permiso de operario o sin flag", async () => {
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue(interventions);
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const { unmount } = renderWithProviders(
      <PlanInterventionsPanel planId="7" allowReinspectionRequest />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Solicitar reinspección" })).not.toBeInTheDocument();
    unmount();

    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    renderWithProviders(<PlanInterventionsPanel planId="7" />, {
      path: "/execution",
    });
    expect(await screen.findByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Solicitar reinspección" })).not.toBeInTheDocument();
  });

  it("ordena las intervenciones por fecha, tarea, operario y resultado", async () => {
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue(
      interventions,
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <PlanInterventionsPanel planId="7" planCode="PM-2026-007" />,
      { path: "/execution" },
    );
    await screen.findByText("Revisar rodamientos");
    for (const header of ["Fecha", "Tarea", "Operario", "Resultado"]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });
});

describe("ReinspectionDetailModal", () => {
  it("no consulta ni renderiza cuando está cerrado", () => {
    const spy = vi.spyOn(executionUseCases, "getCompatReinspection");
    renderWithProviders(
      <ReinspectionDetailModal open={false} reinspectionId="500" onClose={() => {}} />,
      { path: "/execution" },
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();
  });

  it("carga y muestra detalle completo de la reinspección", async () => {
    vi.spyOn(executionUseCases, "getCompatReinspection").mockResolvedValue(
      makeReinspection({
        id: "500",
        status: "atendida",
        planCode: "PM-2026-007",
        lineName: "Línea 1",
        taskTitle: "Revisar rodamientos",
        supportTechnicianName: "Apoyo",
        resolverTechnicianName: "Resolutor",
        result: "Corregido",
        closedAt: new Date("2026-06-06T10:00:00.000Z"),
      }),
    );
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    renderWithProviders(
      <ReinspectionDetailModal open reinspectionId="500" onClose={() => {}} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByRole("dialog", { name: "Detalle de la reinspección" }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/PM-2026-007/)).toBeInTheDocument();
    expect(screen.getByText("Revisar rodamientos")).toBeInTheDocument();
    expect(screen.getByText("Apoyo")).toBeInTheDocument();
    expect(screen.getByText("Resolutor")).toBeInTheDocument();
    expect(screen.getByText("Corregido")).toBeInTheDocument();
    expect(screen.getByText("Resuelta")).toBeInTheDocument();
    expect(screen.getByText(/Requiere verificación adicional/)).toBeInTheDocument();
  });

  it("muestra error y reintenta la consulta", async () => {
    vi.spyOn(executionUseCases, "getCompatReinspection")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(makeReinspection());
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    const user = userEvent.setup();
    renderWithProviders(
      <ReinspectionDetailModal open reinspectionId="500" onClose={() => {}} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText(
        "No fue posible obtener el detalle de la reinspección.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("pendiente")).toBeInTheDocument();
  });
});

describe("ResolveReinspectionModal", () => {
  const reinspection = makeReinspection({
    id: "500",
    planCode: "PM-2026-007",
    supportTechnicianName: "Apoyo",
  });

  it("no renderiza cerrado", () => {
    renderWithProviders(
      <ResolveReinspectionModal
        open={false}
        plan={null}
        reinspection={reinspection}
        onClose={() => {}}
      />,
      { path: "/execution" },
    );
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("resuelve con el resultado manual seleccionado y notifica", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    const spy = vi
      .spyOn(executionUseCases, "resolveReinspection")
      .mockResolvedValue(makeReinspection({ status: "atendida" }));
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ResolveReinspectionModal
        open
        plan={makeExecutionPlan()}
        reinspection={reinspection}
        onClose={onClose}
      />,
      { path: "/execution" },
    );
    expect(
      await screen.findByRole("dialog", { name: "Resolver reinspección" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Apoyo asignado: Apoyo")).toBeInTheDocument();
    const select = screen.getByLabelText(/Resultado manual/);
    expect(select).toHaveValue("confirmed");
    await user.selectOptions(select, "corrected");
    await user.click(screen.getByRole("button", { name: "Registrar resultado" }));
    await waitFor(() =>
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({ role: "technician" }),
        { reinspectionId: "500", manualResult: "corrected" },
      ),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Reinspección resuelta",
      tone: "success",
    });
    expect(useToastStore.getState().toasts[0]?.description).toContain(
      "Corregido",
    );
    expect(onClose).toHaveBeenCalled();
  });

  it("muestra error del servidor y no cierra", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    vi.spyOn(executionUseCases, "resolveReinspection").mockRejectedValueOnce(
      new AppError("X", "Sin permiso en la línea"),
    );
    const onClose = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ResolveReinspectionModal
        open
        plan={null}
        reinspection={makeReinspection({ planCode: undefined })}
        onClose={onClose}
      />,
      { path: "/execution" },
    );
    await user.click(
      await screen.findByRole("button", { name: "Registrar resultado" }),
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Sin permiso en la línea",
    );
    expect(onClose).not.toHaveBeenCalled();
  });
});

describe("ExecutionProvider y contexto", () => {
  it("los hooks de contexto fallan fuera del proveedor", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() => renderHook(() => useExecutionState())).toThrow(
      "useExecutionState debe usarse dentro de ExecutionProvider.",
    );
    expect(() => renderHook(() => useExecutionDispatch())).toThrow(
      "useExecutionDispatch debe usarse dentro de ExecutionProvider.",
    );
    consoleError.mockRestore();
  });

  it("el proveedor expone estado inicial y despacho de acciones", async () => {
    function Consumer() {
      const state = useExecutionState();
      const dispatch = useExecutionDispatch();
      return (
        <>
          <span data-testid="selected">{state.selectedTaskId || "ninguna"}</span>
          <button
            type="button"
            onClick={() =>
              dispatch({ type: "task/selected", taskId: "100" })
            }
          >
            Seleccionar
          </button>
        </>
      );
    }
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionProvider>
        <Consumer />
      </ExecutionProvider>,
      { path: "/execution" },
    );
    expect(await screen.findByTestId("selected")).toHaveTextContent("ninguna");
    await user.click(screen.getByRole("button", { name: "Seleccionar" }));
    expect(screen.getByTestId("selected")).toHaveTextContent("100");
  });
});

describe("ExecutionPage", () => {
  const plans = [
    makeExecutionPlan({
      id: "7",
      code: "PM-2026-007",
      status: "en-ejecucion",
      tasks: [makeExecutionTask({ id: "100", title: "Revisar rodamientos" })],
    }),
    makeExecutionPlan({
      id: "8",
      code: "PM-2026-008",
      status: "completado",
      tasks: [makeExecutionTask({ id: "101", completed: true })],
    }),
  ];

  it("como operario muestra resumen, selector de planes y permite cerrar plan", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue(plans);
    vi.spyOn(executionUseCases, "getOperatorOverview").mockResolvedValue({
      plans: [],
      lines: [],
    });
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue([]);
    const completeSpy = vi
      .spyOn(executionUseCases, "completeExecutionPlan")
      .mockResolvedValue({ ...plans[0]!, status: "completado", progress: 100 });
    const onSearchChange = vi.fn();
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={onSearchChange} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText("Mis planes y tareas asignadas"),
    ).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "Cerrar plan" })).toBeInTheDocument();
    expect(await screen.findByText("No tienes planes asignados en este momento.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /PM-2026-008/ }));
    expect(onSearchChange).toHaveBeenCalledWith({ plan: "8" });
    await user.click(screen.getByRole("button", { name: "Cerrar plan" }));
    await waitFor(() =>
      expect(completeSpy).toHaveBeenCalledWith(
        expect.objectContaining({ role: "operator" }),
        "7",
      ),
    );
    expect(useToastStore.getState().toasts[0]).toMatchObject({
      title: "Plan cerrado",
      tone: "success",
    });
  });

  it("como operario maneja error al cerrar y estado vacío", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("operator") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue(plans);
    vi.spyOn(executionUseCases, "getOperatorOverview").mockResolvedValue({
      plans: [],
      lines: [],
    });
    vi.spyOn(executionUseCases, "listPlanInterventions").mockResolvedValue([]);
    vi.spyOn(executionUseCases, "completeExecutionPlan").mockRejectedValueOnce(
      new AppError("X", "Plan ya cerrado"),
    );
    const user = userEvent.setup();
    const { unmount } = renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={() => {}} />,
      { path: "/execution" },
    );
    await user.click(await screen.findByRole("button", { name: "Cerrar plan" }));
    await waitFor(() =>
      expect(useToastStore.getState().toasts[0]).toMatchObject({
        title: "No se pudo cerrar el plan",
        description: "Plan ya cerrado",
        tone: "error",
      }),
    );
    unmount();

    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([]);
    renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={() => {}} />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Sin planes asignados")).toBeInTheDocument();
  });

  it("como jefe muestra tabla general y navega a planes y reinspecciones", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue(plans);
    const user = userEvent.setup();
    const { router } = renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={() => {}} />,
      { path: "/execution" },
    );
    expect(await screen.findByText("Seguimiento de ejecución")).toBeInTheDocument();
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
    expect(screen.getByText("Operarios")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Todas las reinspecciones" }));
    await waitFor(() =>
      expect(router.state.location.pathname).toBe("/execution/reinspections"),
    );
    await user.click(await screen.findByText("PM-2026-008"));
    await waitFor(() => expect(router.state.location.pathname).toBe("/plans/8"));
  });

  it("como técnico permite abrir la resolución de una reinspección activa", async () => {
    const technician = userForRole("technician");
    useSessionStore.setState({ session: makeSession({ user: technician }) });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([
      makeExecutionPlan({
        id: "7",
        code: "PM-2026-007",
        status: "en-ejecucion",
        reinspections: [makeReinspection({ id: "500", status: "pendiente" })],
      }),
    ]);
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={() => {}} />,
      { path: "/execution" },
    );
    await user.click(
      await screen.findByRole("button", { name: "Registrar resultado" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Resolver reinspección" }),
    ).toBeInTheDocument();
  });

  it("muestra error de carga y reintenta", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("boss") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(plans);
    const user = userEvent.setup();
    renderWithProviders(
      <ExecutionPage search={{ plan: "" }} onSearchChange={() => {}} />,
      { path: "/execution" },
    );
    expect(
      await screen.findByText(
        "No fue posible cargar los planes asignados. Revisa la sesión y vuelve a intentar.",
      ),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("PM-2026-007")).toBeInTheDocument();
  });
});

describe("ReinspectionsPage", () => {
  const rows = [
    makeReinspection({
      id: "500",
      planCode: "PM-2026-007",
      lineName: "Línea 1",
      status: "pendiente",
      reason: "Pendiente de revisar",
      operatorName: "Carlos",
    }),
    makeReinspection({
      id: "501",
      planCode: "PM-2026-008",
      lineName: "Línea 2",
      status: "atendida",
      reason: "Ya atendida",
      operatorName: "Diana",
      result: "Correcto",
    }),
  ];

  it("como técnico lista reinspecciones, filtra y permite resolver pendientes", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("technician") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([
      makeExecutionPlan({ id: "7", code: "PM-2026-007" }),
    ]);
    const listSpy = vi
      .spyOn(executionUseCases, "listCompatReinspections")
      .mockResolvedValue(rows);
    const resolveSpy = vi
      .spyOn(executionUseCases, "resolveReinspection")
      .mockResolvedValue(makeReinspection({ status: "atendida" }));
    const user = userEvent.setup();
    renderWithProviders(<ReinspectionsPage />, {
      path: "/execution/reinspections",
    });
    expect(await screen.findByText("Pendiente de revisar")).toBeInTheDocument();
    expect(screen.getByText("Ya atendida")).toBeInTheDocument();
    expect(screen.getByText("Con resultado")).toBeInTheDocument();
    expect(listSpy).toHaveBeenCalledWith(
      expect.objectContaining({ role: "technician" }),
      {},
    );

    // Solo la pendiente permite resolver
    const resolveButtons = screen.getAllByRole("button", {
      name: "Registrar resultado",
    });
    expect(resolveButtons).toHaveLength(1);
    await user.click(resolveButtons[0]!);
    expect(
      await screen.findByRole("dialog", { name: "Resolver reinspección" }),
    ).toBeInTheDocument();
    await user.click(
      within(screen.getByRole("dialog")).getByRole("button", {
        name: "Registrar resultado",
      }),
    );
    await waitFor(() => expect(resolveSpy).toHaveBeenCalled());
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );

    await user.selectOptions(
      screen.getByLabelText("Filtrar reinspecciones por estado"),
      "pendiente",
    );
    await waitFor(() =>
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ role: "technician" }),
        { status: "pendiente" },
      ),
    );
    await user.selectOptions(
      screen.getByLabelText("Filtrar reinspecciones por plan"),
      "7",
    );
    await waitFor(() =>
      expect(listSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ role: "technician" }),
        { status: "pendiente", planId: "7" },
      ),
    );

    const callsBefore = listSpy.mock.calls.length;
    await user.click(screen.getByRole("button", { name: "Actualizar" }));
    await waitFor(() =>
      expect(listSpy.mock.calls.length).toBeGreaterThan(callsBefore),
    );
  });

  it("abre el detalle al tocar una fila y oculta acciones sin permiso", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([]);
    vi.spyOn(executionUseCases, "listCompatReinspections").mockResolvedValue(rows);
    vi.spyOn(executionUseCases, "getCompatReinspection").mockResolvedValue(rows[0]!);
    const user = userEvent.setup();
    renderWithProviders(<ReinspectionsPage />, {
      path: "/execution/reinspections",
    });
    expect(await screen.findByText("Pendiente de revisar")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Registrar resultado" }),
    ).not.toBeInTheDocument();
    await user.click(screen.getByText("Pendiente de revisar"));
    expect(
      await screen.findByRole("dialog", { name: "Detalle de la reinspección" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cerrar diálogo" }));
    await waitFor(() =>
      expect(screen.queryByRole("dialog")).not.toBeInTheDocument(),
    );
  });

  it("ordena las reinspecciones por plan, operario, estado y fecha de solicitud", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([]);
    vi.spyOn(executionUseCases, "listCompatReinspections").mockResolvedValue(
      rows,
    );
    const user = userEvent.setup();
    renderWithProviders(<ReinspectionsPage />, {
      path: "/execution/reinspections",
    });
    await screen.findByText("Pendiente de revisar");
    for (const header of ["Plan", "Operario", "Estado", "Solicitada"]) {
      await user.click(
        screen.getByRole("button", { name: `Ordenar por ${header}` }),
      );
      expect(
        screen.getByRole("columnheader", { name: header }),
      ).toHaveAttribute("aria-sort", "ascending");
    }
  });

  it("muestra error de carga y reintenta", async () => {
    useSessionStore.setState({
      session: makeSession({ user: userForRole("admin") }),
    });
    vi.spyOn(executionUseCases, "listExecutionPlans").mockResolvedValue([]);
    vi.spyOn(executionUseCases, "listCompatReinspections")
      .mockRejectedValueOnce(new AppError("X", "Fallo"))
      .mockResolvedValueOnce(rows);
    const user = userEvent.setup();
    renderWithProviders(<ReinspectionsPage />, {
      path: "/execution/reinspections",
    });
    expect(
      await screen.findByText("No fue posible cargar las reinspecciones."),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByText("Pendiente de revisar")).toBeInTheDocument();
  });
});

describe("fixtures de ejecución", () => {
  it("renderHookWithQuery sigue disponible para otras suites", () => {
    expect(typeof renderHookWithQuery).toBe("function");
  });
});
