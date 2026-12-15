import {
  ExecutionPage,
  type ExecutionSearch,
} from "#/features/execution/presentation/pages/ExecutionPage";
import { createFileRoute, useNavigate } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/execution/")({
  validateSearch: (search: Record<string, unknown>): ExecutionSearch => ({
    plan: typeof search.plan === "string" ? search.plan : "",
  }),
  component: RouteComponent,
});

function RouteComponent() {
  const search = Route.useSearch();
  const navigate = useNavigate();

  return (
    <ExecutionPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/execution",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
