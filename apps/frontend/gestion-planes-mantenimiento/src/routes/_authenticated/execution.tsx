import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/execution")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/execution"!</div>;
}
