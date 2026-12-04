import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/sensors")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/sensors"!</div>;
}
