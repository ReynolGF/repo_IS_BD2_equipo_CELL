import { ShiftsPage } from "#/features/shifts/presentation/pages/ShiftsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/shifts")({
  staticData: { permission: "shifts.view" },
  component: ShiftsPage,
});
