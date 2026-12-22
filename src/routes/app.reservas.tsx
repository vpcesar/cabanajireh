import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { useRooms } from "@/hooks/use-rooms";
import { PageHeader } from "@/components/page-header";
import { DataTable } from "@/components/data-table";
import { ReservationDialog, type ReservationDraft } from "@/components/reservation-dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Plus, Pencil, MessageCircle, Link2, Sparkles } from "lucide-react";
import { AiAssistant } from "@/components/ai-assistant";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { formatBRL } from "@/lib/format";
import { RESERVATION_STATUSES, STATUS_INFO, checkinInfo, statusInfo } from "@/lib/reservations";
import { Badge } from "@/components/ui/badge";
import { whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/app/reservas")({
  head: () => ({ meta: [{ title: "Reservas — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: ReservasPage,
});

const PAGE = 200;

function ReservasPage() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const qc = useQueryClient();
  const [filter, setFilter] = useState<string>("all");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<ReservationDraft | null>(null);
  const [aiFor, setAiFor] = useState<{ id: string } | null>(null);
  const { data: rooms = [] } = useRooms(cid);

  const { data: reservas = [] } = useQuery({
    queryKey: ["reservas", "lista", cid, filter],
    enabled: !!cid,
    queryFn: async () => {
      let q = supabase.from("appointment").select("*")
        .eq("company_id", cid!).eq("is_block", false).not("check_in", "is", null);
      if (filter !== "all") q = q.eq("status", filter as any);
      const { data, error } = await q.order("check_in", { ascending: false }).order("id").limit(PAGE);
      if (error) throw error;
      return data ?? [];
    },
  });

  const setStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: string }) => {
      const { error } = await supabase.from("appointment").update({ status: status as any }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reservas"] });
      qc.invalidateQueries({ queryKey: ["dashboard"] });
      toast.success("Status atualizado");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const copyCheckin = async (token: string) => {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}/checkin/${token}`);
      toast.success("Link de check-in copiado");
    } catch {
      toast.error("Não foi possível copiar o link");
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reservas"
        description="Acompanhe pagamentos, confirme e conclua o check-in"
        action={
          <div className="flex gap-2">
            <AiAssistant companyId={cid} openFor={aiFor} />
            <Button onClick={() => { setDraft({}); setDialogOpen(true); }} disabled={!rooms.length}><Plus className="w-4 h-4 mr-1" /> Nova reserva</Button>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {[{ v: "all", label: "Todas" }, ...RESERVATION_STATUSES.map((s) => ({ v: s as string, label: STATUS_INFO[s]?.label ?? s }))].map((t) => (
          <Button key={t.v} size="sm" variant={filter === t.v ? "default" : "outline"} onClick={() => setFilter(t.v)}>{t.label}</Button>
        ))}
      </div>

      <DataTable
        data={reservas as any[]}
        searchableKeys={["customer_name", "customer_phone", "service_name"]}
        emptyMessage="Nenhuma reserva encontrada."
        columns={[
          {
            key: "customer_name", header: "Hóspede",
            render: (r) => (
              <div>
                <div className="font-medium">{r.customer_name}</div>
                <div className="text-xs text-muted-foreground">{r.customer_phone}{r.source === "online" ? " · pelo site" : ""}</div>
                {(r.arrival_time || r.vehicle_plate || r.guest_document) && (
                  <div className="text-xs text-muted-foreground">
                    {[r.arrival_time && `chegada ${r.arrival_time}`, r.vehicle_plate && `placa ${r.vehicle_plate}`, r.guest_document && `doc. ${r.guest_document}`].filter(Boolean).join(" · ")}
                  </div>
                )}
              </div>
            ),
          },
          { key: "service_name", header: "Acomodação" },
          {
            key: "check_in", header: "Período",
            render: (r) => `${format(parseISO(r.check_in), "dd/MM/yy")} → ${format(parseISO(r.check_out), "dd/MM/yy")} · ${r.nights ?? "—"}n`,
          },
          { key: "price", header: "Valor", render: (r) => formatBRL(Number(r.price ?? 0)) },
          {
            key: "status", header: "Status",
            render: (r) => (
              <Select value={r.status} onValueChange={(v) => setStatus.mutate({ id: r.id, status: v })}>
                <SelectTrigger aria-label={`Status da reserva de ${r.customer_name}`} className={`h-8 w-44 border-0 text-xs font-medium ${statusInfo(r.status).cls}`}>
                  <SelectValue>{statusInfo(r.status).label}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {RESERVATION_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_INFO[s]?.label}</SelectItem>)}
                </SelectContent>
              </Select>
            ),
          },
          {
            key: "checkin", header: "Check-in",
            render: (r) => <Badge className={`${checkinInfo(r.status).cls} border-0 whitespace-nowrap`}>{checkinInfo(r.status).label}</Badge>,
          },
          {
            key: "actions", header: "", className: "text-right",
            render: (r) => (
              <div className="flex gap-1 justify-end">
                {r.customer_phone && (
                  <Button size="icon" variant="ghost" asChild>
                    <a href={whatsappLink(r.customer_phone, `Olá ${r.customer_name?.split(" ")[0] ?? ""}! Aqui é da Cabanas Jireh, sobre sua reserva no ${r.service_name}.`)}
                      target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${r.customer_name}`}>
                      <MessageCircle className="w-4 h-4" />
                    </a>
                  </Button>
                )}
                <Button size="icon" variant="ghost" aria-label={`Gerar mensagem com IA para ${r.customer_name}`} onClick={() => setAiFor({ id: r.id })}><Sparkles className="w-4 h-4 text-primary" /></Button>
                <Button size="icon" variant="ghost" aria-label="Copiar link de check-in" onClick={() => copyCheckin(r.checkin_token)}><Link2 className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Abrir reserva de ${r.customer_name}`} onClick={() => { setDraft(r); setDialogOpen(true); }}><Pencil className="w-4 h-4" /></Button>
              </div>
            ),
          },
        ]}
      />
      {reservas.length === PAGE && <p className="text-xs text-muted-foreground">Mostrando as {PAGE} reservas mais recentes. Use os filtros para ver as demais.</p>}

      {cid && <ReservationDialog open={dialogOpen} onOpenChange={setDialogOpen} companyId={cid} rooms={rooms} draft={draft}
        onOpenAssistant={(id) => { setDialogOpen(false); setAiFor({ id }); }} />}
    </div>
  );
}
