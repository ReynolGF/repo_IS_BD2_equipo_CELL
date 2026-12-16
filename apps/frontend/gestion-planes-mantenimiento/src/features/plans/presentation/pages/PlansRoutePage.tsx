import { useNavigate, useSearch } from "@tanstack/react-router";
import { PlansPage } from "./PlansPage";

export function PlansRoutePage() {
  const search = useSearch({ from: "/_authenticated/plans/" });
  const navigate = useNavigate();
  return (
    <PlansPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/plans",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
