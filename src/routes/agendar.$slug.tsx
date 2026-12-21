import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/agendar/$slug")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/reservar/$slug", params: { slug: params.slug } });
  },
  component: () => null,
});
