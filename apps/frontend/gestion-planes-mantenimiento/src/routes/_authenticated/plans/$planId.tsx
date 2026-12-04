import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/plans/$planId")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/plans/$planId"!</div>;
}
