import { createFileRoute } from "@tanstack/react-router";
import {
  sensorsSearchSchema,
} from "#/features/sensores/application/schemas/sensorsSearch.schema";
import {
  SensorsRoutePage,
} from "#/features/sensores/presentation/pages/SensorsRoutePage";
import type { SensorsSearch } from "#/features/sensores/presentation/pages/SensorsPage";

export const Route = createFileRoute("/_authenticated/sensors/")({
  validateSearch: (search: Record<string, unknown>): SensorsSearch =>
    sensorsSearchSchema.parse(search),
  staticData: { permission: "sensors.view" },
  component: SensorsRoutePage,
});
