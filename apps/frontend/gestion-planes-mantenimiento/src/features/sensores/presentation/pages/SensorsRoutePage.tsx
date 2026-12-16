import { useNavigate, useSearch } from "@tanstack/react-router";
import { SensorsPage } from "./SensorsPage";

export function SensorsRoutePage() {
  const search = useSearch({ from: "/_authenticated/sensors/" });
  const navigate = useNavigate();
  return (
    <SensorsPage
      search={search}
      onSearchChange={(patch) =>
        void navigate({
          to: "/sensors",
          search: { ...search, ...patch },
          replace: true,
        })
      }
    />
  );
}
