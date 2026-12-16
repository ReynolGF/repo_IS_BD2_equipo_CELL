import {
  TechnicianPage,
} from "#/features/technicians/presentation/pages/TechnicianPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/technicians")({
  staticData: { permission: "technicians.view" },
  component: TechnicianPage,
});
