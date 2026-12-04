import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/systems")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/systems"!</div>;
}
