import { createFileRoute } from "@tanstack/react-router";
import {
  executionSearchSchema,
} from "#/features/execution/application/schemas/executionSearch.schema";
import {
  ExecutionRoutePage,
} from "#/features/execution/presentation/pages/ExecutionRoutePage";
import type {
  ExecutionSearch,
} from "#/features/execution/presentation/pages/ExecutionPage";

export const Route = createFileRoute("/_authenticated/execution/")({
  validateSearch: (search: Record<string, unknown>): ExecutionSearch =>
    executionSearchSchema.parse(search),
  component: ExecutionRoutePage,
});
