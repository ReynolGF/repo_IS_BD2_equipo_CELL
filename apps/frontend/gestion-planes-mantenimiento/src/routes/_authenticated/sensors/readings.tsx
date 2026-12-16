import {
  SensorsReadingsPage,
} from "#/features/sensores/presentation/pages/SensorsReadingsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sensors/readings")({
  staticData: { permission: "sensors.view" },
  component: SensorsReadingsPage,
});
