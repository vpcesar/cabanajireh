import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight, ExternalLink } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { format, addDays, parseISO, startOfDay, differenceInCalendarDays } from "date-fns";
import { ptBR } from "date-fns/locale";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/app/calendario")({ component: ReservasPage });

const STATUS_LABEL: Record<string, { label: string; cls: string }> = {
  agendado: { label: "Reservado", cls: "bg-blue-100 text-blue-700" },
  confirmado: { label: "Confirmado", cls: "bg-emerald-100 text-emerald-700" },
  em_atendimento: { label: "Hospedado", cls: "bg-amber-100 text-amber-700" },
  concluido: { label: "Check-out", cls: "bg-slate-100 text-slate-700" },
  cancelado: { label: "Cancelado", cls: "bg-rose-100 text-rose-700" },
  faltou: { label: "No-show", cls: "bg-rose-100 text-rose-700" },
};

function ReservasPage() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const [anchor, setAnchor] = useState(startOfDay(new Date()));
  const [statusFilter, setStatusFilter] = useState<string>("all");

  // janela de 14 dias a partir do anchor
  const days = useMemo(() => Array.from({ length: 14 }).map((_, i) => addDays(anchor, i)), [anchor]);
  const windowStart = anchor;
  const windowEnd = addDays(anchor, 14);

  const { data: rooms = [] } = useQuery({
    queryKey: ["rooms", cid],
    enabled: !!cid,
    queryFn: async () => (await supabase.from("service").select("id,name,price,capacity").eq("company_id", cid!).eq("active", true).order("name")).data ?? [],
  });

  const { data: reservas = [] } = useQuery({
    queryKey: ["reservas", cid, anchor.toISOString()],
    enabled: !!cid,
    queryFn: async () => {
      const { data } = await supabase
        .from("appointment")
        .select("*")
        .eq("company_id", cid!)
        .or(`and(check_in.gte.${format(windowStart, "yyyy-MM-dd")},check_in.lt.${format(windowEnd, "yyyy-MM-dd")}),and(check_out.gt.${format(windowStart, "yyyy-MM-dd")},check_in.lt.${format(windowEnd, "yyyy-MM-dd")})`)
        .order("check_in", { ascending: true });
      return data ?? [];
    },
  });

  const filtered = (reservas as any[]).filter((r) => {
    if (statusFilter !== "all" && r.status !== statusFilter) return false;
    return true;
  });

  // Ocupação por quarto x dia
  const occupancy = useMemo(() => {
    const map = new Map<string, Map<string, any>>();
    rooms.forEach((r: any) => map.set(r.id, new Map()));
    filtered.forEach((res: any) => {
      if (!res.check_in || !res.check_out) return;
      if (res.status === "cancelado" || res.status === "faltou") return;
      const ci = parseISO(res.check_in);
      const co = parseISO(res.check_out);
      days.forEach((d) => {
        if (d >= ci && d < co) {
          map.get(res.service_id)?.set(format(d, "yyyy-MM-dd"), res);
        }
      });
    });
    return map;
  }, [filtered, rooms, days]);

  const occRate = useMemo(() => {
    const totalCells = rooms.length * days.length;
    if (!totalCells) return 0;
    let occ = 0;
    occupancy.forEach((row) => { occ += row.size; });
    return occ / totalCells;
  }, [occupancy, rooms.length, days.length]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reservas"
        description="Mapa de ocupação por quarto e período"
        action={company?.slug && (
          <Link to="/reservar/$slug" params={{ slug: company.slug }} target="_blank">
            <Button variant="outline"><ExternalLink className="w-4 h-4 mr-1" /> Abrir página pública</Button>
          </Link>
        )}
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => setAnchor(addDays(anchor, -7))}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-medium px-2">
            {format(anchor, "dd MMM", { locale: ptBR })} — {format(addDays(anchor, 13), "dd MMM yyyy", { locale: ptBR })}
          </span>
          <Button variant="outline" size="sm" onClick={() => setAnchor(addDays(anchor, 7))}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(startOfDay(new Date()))}>Hoje</Button>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-40 h-9"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos status</SelectItem>
              <SelectItem value="agendado">Reservado</SelectItem>
              <SelectItem value="confirmado">Confirmado</SelectItem>
              <SelectItem value="em_atendimento">Hospedado</SelectItem>
              <SelectItem value="concluido">Check-out</SelectItem>
              <SelectItem value="cancelado">Cancelado</SelectItem>
            </SelectContent>
          </Select>
          <Badge variant="outline" className="text-xs">Ocupação: {Math.round(occRate * 100)}%</Badge>
        </div>
      </div>

      {/* Mapa de ocupação */}
      <div className="bg-white border rounded-lg overflow-x-auto">
        {rooms.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">Cadastre quartos pra ver o mapa de ocupação.</div>
        ) : (
          <div className="min-w-max">
            <div className="grid text-xs" style={{ gridTemplateColumns: `180px repeat(${days.length}, minmax(54px,1fr))` }}>
              <div className="bg-muted/40 p-2 border-b border-r font-semibold">Quarto</div>
              {days.map((d) => (
                <div key={d.toISOString()} className="p-2 text-center border-b border-r last:border-r-0 bg-muted/40">
                  <div className="uppercase text-muted-foreground">{format(d, "EEE", { locale: ptBR })}</div>
                  <div className="font-semibold">{format(d, "dd/MM")}</div>
                </div>
              ))}
              {rooms.map((room: any) => (
                <div key={room.id} className="contents">
                  <div className="p-2 border-r border-b text-sm font-medium truncate">{room.name}</div>
                  {days.map((d) => {
                    const key = format(d, "yyyy-MM-dd");
                    const res = occupancy.get(room.id)?.get(key);
                    const status = res?.status ?? null;
                    const cls = status ? STATUS_LABEL[status]?.cls ?? "bg-slate-100" : "bg-emerald-50";
                    return (
                      <div key={key} className={`border-r border-b last:border-r-0 min-h-[40px] p-1 text-[10px] ${res ? cls : "bg-white"}`} title={res ? `${res.customer_name} · ${STATUS_LABEL[res.status]?.label}` : "Livre"}>
                        {res && <div className="truncate font-semibold">{res.customer_name?.split(" ")[0]}</div>}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Lista por período */}
      <div className="bg-white border rounded-lg">
        <div className="p-4 border-b font-semibold text-sm">Reservas no período</div>
        {filtered.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">Nenhuma reserva no período.</div>
        ) : (
          <div className="divide-y">
            {filtered.map((r: any) => {
              const ci = r.check_in ? parseISO(r.check_in) : null;
              const co = r.check_out ? parseISO(r.check_out) : null;
              const n = r.nights ?? (ci && co ? differenceInCalendarDays(co, ci) : 1);
              const st = STATUS_LABEL[r.status] ?? { label: r.status, cls: "bg-slate-100" };
              return (
                <div key={r.id} className="p-3 flex items-center gap-3 text-sm">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold truncate">{r.customer_name}</div>
                    <div className="text-xs text-muted-foreground truncate">{r.service_name}</div>
                  </div>
                  <div className="text-xs hidden md:block">
                    {ci ? format(ci, "dd/MM", { locale: ptBR }) : "—"} → {co ? format(co, "dd/MM", { locale: ptBR }) : "—"} · {n}n
                  </div>
                  <div className="text-xs font-semibold w-20 text-right">{formatBRL(Number(r.price ?? 0))}</div>
                  <Badge className={`${st.cls} border-0`}>{st.label}</Badge>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
