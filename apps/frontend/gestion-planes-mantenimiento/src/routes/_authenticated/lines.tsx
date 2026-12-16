import { LinesPage } from "#/features/lines/presentation/pages/LinesPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/lines")({
  staticData: { permission: "lines.view" },
  component: LinesPage,
});
