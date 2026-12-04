import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/_authenticated/lines")({
  component: RouteComponent,
});

function RouteComponent() {
  return <div>Hello "/_authenticated/lines"!</div>;
}
