import { SystemsPage } from "#/features/systems/presentation/pages/SystemsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/systems")({
  staticData: { permission: "systems.view" },
  component: SystemsPage,
});
