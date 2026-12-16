import { useNavigate, useSearch } from "@tanstack/react-router";
import { ExecutionPage } from "./ExecutionPage";

export function ExecutionRoutePage() {
  const search = useSearch({ from: "/_authenticated/execution/" });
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
