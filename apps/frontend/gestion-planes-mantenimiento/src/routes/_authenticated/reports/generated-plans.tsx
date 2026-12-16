import {
  GeneratedPlansPage,
} from "#/features/reports/presentation/pages/GeneratedPlansPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reports/generated-plans")({
  component: GeneratedPlansPage,
});
