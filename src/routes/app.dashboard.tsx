import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { useRooms } from "@/hooks/use-rooms";
import { PageHeader } from "@/components/page-header";
import { KpiCard } from "@/components/kpi-card";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BedDouble, CalendarCheck, Clock, TrendingUp, ArrowRight } from "lucide-react";
import { addDays, endOfMonth, format, getDaysInMonth, parseISO, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatBRL } from "@/lib/format";
import { isActiveStatus, statusInfo } from "@/lib/reservations";
import { AiAssistant } from "@/components/ai-assistant";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/app/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: Dashboard,
});

const ymd = (d: Date) => format(d, "yyyy-MM-dd");

function Dashboard() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const { data: rooms = [] } = useRooms(cid);

  const { data, isLoading } = useQuery({
    queryKey: ["dashboard", cid],
    enabled: !!cid,
    queryFn: async () => {
      const now = new Date();
      const today = ymd(now);
      const mStart = ymd(startOfMonth(now));
      const mEndExclusive = ymd(addDays(endOfMonth(now), 1));
      const cols = "id, customer_name, service_name, service_id, check_in, check_out, nights, price, status, is_block";
      const [month, upcoming, pending] = await Promise.all([
        supabase.from("appointment").select(cols).eq("company_id", cid!)
          .not("check_in", "is", null).lt("check_in", mEndExclusive).gt("check_out", mStart),
        supabase.from("appointment").select(cols).eq("company_id", cid!).eq("is_block", false)
          .gte("check_in", today).in("status", ["pendente", "confirmada"]).order("check_in").limit(6),
        supabase.from("appointment").select("id", { count: "exact", head: true }).eq("company_id", cid!)
          .eq("is_block", false).eq("status", "pendente"),
      ]);
      const active = (month.data ?? []).filter((r) => isActiveStatus(r.status));
      const guests = active.filter((r) => !r.is_block);
      const startedThisMonth = guests.filter((r) => r.check_in! >= mStart);
      const revenue = startedThisMonth
        .filter((r) => r.status === "confirmada" || r.status === "checkin_concluido")
        .reduce((s, r) => s + Number(r.price ?? 0), 0);
      // noites ocupadas dentro do mês
      let occupiedNights = 0;
      for (const r of active) {
        const from = r.check_in! > mStart ? r.check_in! : mStart;
        const to = r.check_out! < mEndExclusive ? r.check_out! : mEndExclusive;
        occupiedNights += Math.max(0, Math.round((parseISO(to).getTime() - parseISO(from).getTime()) / 86_400_000));
      }
      return {
        revenue,
        reservations: startedThisMonth.length,
        occupiedNights,
        daysInMonth: getDaysInMonth(now),
        pending: pending.count ?? 0,
        upcoming: upcoming.data ?? [],
        departures: guests.filter((r) => r.check_out === today),
      };
    },
  });

  const capacityNights = rooms.length * (data?.daysInMonth ?? 30);
  const occupancy = capacityNights ? Math.round(((data?.occupiedNights ?? 0) / capacityNights) * 100) : 0;
  const monthLabel = format(new Date(), "MMMM", { locale: ptBR });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description={`Resumo de ${monthLabel}`}
        action={
          <div className="flex gap-2">
            <AiAssistant companyId={cid} />
            <Link to="/app/calendario"><Button>Abrir calendário <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
          </div>
        }
      />

      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-busy="true" aria-label="Carregando indicadores">
          {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}
        </div>
      )}
      <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 ${isLoading ? "hidden" : ""}`}>
        <KpiCard variant="cinematic" tone="emerald" label="Receita confirmada" value={formatBRL(data?.revenue ?? 0)} hint="check-ins deste mês" icon={TrendingUp} />
        <KpiCard variant="cinematic" tone="brand" label="Reservas no mês" value={String(data?.reservations ?? 0)} icon={CalendarCheck} />
        <KpiCard variant="cinematic" tone="gold" label="Aguardando pagamento" value={String(data?.pending ?? 0)} hint="reservas pendentes" icon={Clock} />
        <KpiCard variant="cinematic" tone="violet" label="Ocupação do mês" value={`${occupancy}%`} hint={`${data?.occupiedNights ?? 0} noites ocupadas`} icon={BedDouble} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-base">Próximas chegadas</CardTitle>
            <Link to="/app/reservas" className="text-xs text-primary hover:underline">Ver reservas</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.upcoming ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nenhuma chegada prevista.</p>}
            {(data?.upcoming ?? []).map((r) => (
              <div key={r.id} className="flex items-center gap-3 p-2 rounded-md border text-sm">
                <div className="w-14 text-center shrink-0">
                  <div className="font-bold text-primary">{format(parseISO(r.check_in!), "dd/MM")}</div>
                  <div className="text-[10px] text-muted-foreground">{r.nights ?? "—"} noites</div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-medium truncate">{r.customer_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{r.service_name}</div>
                </div>
                <Badge className={`${statusInfo(r.status).cls} border-0 text-[10px]`}>{statusInfo(r.status).label}</Badge>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Saídas de hoje</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.departures ?? []).length === 0 && <p className="text-sm text-muted-foreground">Nenhum check-out hoje.</p>}
            {(data?.departures ?? []).map((r) => (
              <div key={r.id} className="flex items-center justify-between p-2 rounded-md border text-sm">
                <div className="min-w-0">
                  <div className="font-medium truncate">{r.customer_name}</div>
                  <div className="text-xs text-muted-foreground truncate">{r.service_name}</div>
                </div>
                <Badge variant="outline" className="text-[10px]">Check-out</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
