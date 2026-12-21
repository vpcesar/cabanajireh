import { Link, useLocation } from "@tanstack/react-router";
import {
  LayoutDashboard, CalendarDays, CalendarCheck, Users, Home, DollarSign, Settings, LogOut, TreePine, Globe,
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { SITE_NAME } from "@/lib/site";

const ITEMS = [
  { to: "/app/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/app/acomodacoes", label: "Acomodações", icon: Home },
  { to: "/app/calendario", label: "Calendário", icon: CalendarDays },
  { to: "/app/reservas", label: "Reservas", icon: CalendarCheck },
  { to: "/app/hospedes", label: "Hóspedes", icon: Users },
  { to: "/app/financeiro", label: "Financeiro", icon: DollarSign },
  { to: "/app/site", label: "Landing Page", icon: Globe },
  { to: "/app/configuracoes", label: "Configurações", icon: Settings },
] as const;

export function SidebarTenant({ companyName }: { companyName?: string }) {
  const location = useLocation();
  const { signOut } = useAuth();
  return (
    <aside
      className="w-60 shrink-0 min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--sidebar-bg)", color: "var(--sidebar-bg-foreground)" }}
    >
      <div className="px-4 py-5 border-b border-white/10">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
            <TreePine className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold truncate">{companyName ?? SITE_NAME}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/50">Painel</p>
          </div>
        </div>
      </div>
      <nav className="flex-1 px-2 py-3 space-y-0.5 overflow-y-auto">
        {ITEMS.map((it) => {
          const active = location.pathname === it.to || location.pathname.startsWith(it.to + "/");
          return (
            <Link
              key={it.to}
              to={it.to}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-md text-sm transition ${
                active ? "bg-white/10 text-white" : "text-white/70 hover:text-white hover:bg-white/5"
              }`}
            >
              <it.icon className="w-4 h-4" />
              <span className="flex-1">{it.label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="p-3 border-t border-white/10">
        <button
          onClick={() => signOut()}
          className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm text-white/70 hover:text-white hover:bg-white/5"
        >
          <LogOut className="w-4 h-4" /> Sair
        </button>
      </div>
    </aside>
  );
}
