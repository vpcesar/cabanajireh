import { createFileRoute, redirect } from "@tanstack/react-router";

// Endereço antigo: mantém quem tinha o link salvo.
export const Route = createFileRoute("/app/clientes")({
  beforeLoad: () => {
    throw redirect({ to: "/app/hospedes" });
  },
});
