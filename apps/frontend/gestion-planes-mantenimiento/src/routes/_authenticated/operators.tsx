import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/operators")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/operators"!</div>;
}
