import {
  ValidatedPlansPage,
} from "#/features/reports/presentation/pages/ValidatedPlansPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reports/validated-plans")({
  component: ValidatedPlansPage,
});
