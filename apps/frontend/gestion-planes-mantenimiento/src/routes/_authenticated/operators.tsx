import { OperatorsPage } from "#/features/operators/presentation/pages/OperatorsPage";
import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/operators")({
  staticData: { permission: "operators.view" },
  component: OperatorsPage,
});
