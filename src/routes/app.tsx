import { createFileRoute, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { SidebarTenant } from "@/components/sidebar-tenant";
import { useCurrentCompany } from "@/hooks/use-current-company";

export const Route = createFileRoute("/app")({
  beforeLoad: async () => {
    const { data } = await supabase.auth.getUser();
    if (!data.user) {
      throw redirect({ to: "/entrar", search: { tab: "signin" } as any });
    }
    // Forçar troca de senha no primeiro acesso
    const { data: cu } = await supabase
      .from("company_user")
      .select("forcar_troca_senha")
      .eq("user_id", data.user.id)
      .eq("ativo", true)
      .limit(1)
      .maybeSingle();
    if (cu?.forcar_troca_senha) {
      throw redirect({ to: "/trocar-senha" });
    }
  },
  component: AppLayout,
});

function AppLayout() {
  const { data: company, isLoading } = useCurrentCompany();
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const onOnboarding = pathname.endsWith("/onboarding");

  useEffect(() => {
    if (isLoading) return;
    if ((!company || !company.onboarding_concluido) && !onOnboarding) {
      navigate({ to: "/app/onboarding" });
    }
  }, [company, isLoading, navigate, onOnboarding]);

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando…</div>;
  }

  if (onOnboarding) return <Outlet />;

  return (
    <div className="min-h-screen flex" style={{ backgroundColor: "var(--surface)" }}>
      <SidebarTenant companyName={company?.nome_fantasia || company?.name} />
      <div className="flex-1 flex flex-col min-w-0">
        <main className="flex-1 p-6 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
