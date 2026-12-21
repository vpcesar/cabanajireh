import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useState, useMemo } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { useRooms } from "@/hooks/use-rooms";
import { PageHeader } from "@/components/page-header";
import { ReservationDialog, type ReservationDraft } from "@/components/reservation-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ChevronLeft, ChevronRight, Plus, Ban } from "lucide-react";
import { format, addDays, startOfDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { isActiveStatus, statusInfo, STATUS_INFO } from "@/lib/reservations";

export const Route = createFileRoute("/app/calendario")({
  head: () => ({ meta: [{ title: "Calendário — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: CalendarioPage,
});

const DAYS = 21;
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

function CalendarioPage() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const [anchor, setAnchor] = useState(() => startOfDay(new Date()));
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<ReservationDraft | null>(null);

  const days = useMemo(() => Array.from({ length: DAYS }, (_, i) => addDays(anchor, i)), [anchor]);
  const from = ymd(anchor);
  const to = ymd(addDays(anchor, DAYS));

  const { data: rooms = [] } = useRooms(cid);

  const { data: reservas = [] } = useQuery({
    queryKey: ["reservas", "calendario", cid, from],
    enabled: !!cid,
    queryFn: async () => {
      const { data, error } = await supabase.from("appointment").select("*")
        .eq("company_id", cid!).not("check_in", "is", null)
        .lt("check_in", to).gt("check_out", from).order("check_in");
      if (error) throw error;
      return data ?? [];
    },
  });

  // noite ocupada = check_in <= dia < check_out
  const occupancy = useMemo(() => {
    const map = new Map<string, any>();
    for (const r of reservas as any[]) {
      if (!isActiveStatus(r.status)) continue;
      for (const d of days) {
        const key = ymd(d);
        if (key >= r.check_in && key < r.check_out) map.set(`${r.service_id}|${key}`, r);
      }
    }
    return map;
  }, [reservas, days]);

  const occRate = rooms.length ? occupancy.size / (rooms.length * DAYS) : 0;

  const openNew = (d: ReservationDraft) => { setDraft(d); setDialogOpen(true); };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Calendário"
        description="Noites ocupadas por acomodação. Clique em um dia livre para reservar ou bloquear."
        action={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => openNew({ is_block: true })} disabled={!rooms.length}><Ban className="w-4 h-4 mr-1" /> Bloquear datas</Button>
            <Button onClick={() => openNew({})} disabled={!rooms.length}><Plus className="w-4 h-4 mr-1" /> Nova reserva</Button>
          </div>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" aria-label="Semana anterior" onClick={() => setAnchor(addDays(anchor, -7))}><ChevronLeft className="w-4 h-4" /></Button>
          <span className="text-sm font-medium px-2">
            {format(anchor, "dd MMM", { locale: ptBR })} — {format(addDays(anchor, DAYS - 1), "dd MMM yyyy", { locale: ptBR })}
          </span>
          <Button variant="outline" size="sm" aria-label="Próxima semana" onClick={() => setAnchor(addDays(anchor, 7))}><ChevronRight className="w-4 h-4" /></Button>
          <Button variant="ghost" size="sm" onClick={() => setAnchor(startOfDay(new Date()))}>Hoje</Button>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2 text-xs">
          {Object.entries(STATUS_INFO).filter(([k]) => k !== "cancelada").map(([k, v]) => (
            <Badge key={k} className={`${v.cls} border-0`}>{v.label}</Badge>
          ))}
          <Badge className="bg-slate-300 text-slate-800 border-0">Bloqueado</Badge>
          <Badge variant="outline">Ocupação: {Math.round(occRate * 100)}%</Badge>
        </div>
      </div>

      <div className="bg-card border rounded-lg overflow-x-auto">
        {rooms.length === 0 ? (
          <div className="p-6 text-sm text-muted-foreground text-center">Cadastre acomodações para ver o calendário.</div>
        ) : (
          <div className="min-w-max">
            <div className="grid text-xs" style={{ gridTemplateColumns: `180px repeat(${DAYS}, minmax(48px,1fr))` }}>
              <div className="bg-muted/40 p-2 border-b border-r font-semibold">Acomodação</div>
              {days.map((d) => {
                const weekend = [5, 6, 0].includes(d.getDay());
                return (
                  <div key={ymd(d)} className={`p-2 text-center border-b border-r last:border-r-0 ${weekend ? "bg-primary/10" : "bg-muted/40"}`}>
                    <div className="uppercase text-muted-foreground">{format(d, "EEEEEE", { locale: ptBR })}</div>
                    <div className="font-semibold">{format(d, "dd/MM")}</div>
                  </div>
                );
              })}
              {rooms.map((room) => (
                <div key={room.id} className="contents">
                  <div className="p-2 border-r border-b text-sm font-medium truncate">{room.name}</div>
                  {days.map((d) => {
                    const key = ymd(d);
                    const res = occupancy.get(`${room.id}|${key}`);
                    const cls = res ? (res.is_block ? "bg-slate-300 text-slate-800" : statusInfo(res.status).cls) : "hover:bg-primary/5";
                    const label = res
                      ? res.is_block ? `Bloqueado${res.notes ? ` · ${res.notes}` : ""}` : `${res.customer_name} · ${statusInfo(res.status).label}`
                      : `Livre — ${room.name} em ${format(d, "dd/MM")}`;
                    return (
                      <button
                        key={key} type="button" title={label} aria-label={label}
                        className={`border-r border-b last:border-r-0 min-h-[40px] p-1 text-[10px] text-left ${cls}`}
                        onClick={() => openNew(res ?? { service_id: room.id, check_in: key })}
                      >
                        {res && <span className="block truncate font-semibold">{res.is_block ? "Bloq." : res.customer_name?.split(" ")[0]}</span>}
                      </button>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {cid && (
        <ReservationDialog open={dialogOpen} onOpenChange={setDialogOpen} companyId={cid} rooms={rooms} draft={draft} />
      )}
    </div>
  );
}
