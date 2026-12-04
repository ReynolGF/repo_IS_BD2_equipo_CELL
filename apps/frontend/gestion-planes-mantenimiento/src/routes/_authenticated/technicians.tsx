import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/technicians")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/technicians"!</div>;
}
