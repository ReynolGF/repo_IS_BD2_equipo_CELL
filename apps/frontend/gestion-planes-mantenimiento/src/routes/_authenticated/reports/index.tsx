import {
  ReportsIndexPage,
} from "#/features/reports/presentation/pages/ReportsIndexPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/reports/")({
  component: ReportsIndexPage,
});
