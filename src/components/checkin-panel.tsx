import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Bot, Copy, History, MessageCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { parseCheckinDados } from "@/lib/checkin-rules";
import { checkinInfo } from "@/lib/reservations";
import { SITE_NAME, whatsappLink } from "@/lib/site";

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-[8.5rem_minmax(0,1fr)] gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
const none = <span className="text-muted-foreground">Não informado</span>;

/** Bloco "Check-in Digital (IA)" do detalhe da reserva: link, dados coletados, histórico e atalho do assistente. */
export function CheckinPanel({ reservationId, onOpenAssistant }: { reservationId: string; onOpenAssistant?: () => void }) {
  const [showHistory, setShowHistory] = useState(false);

  const { data: r, isLoading, isError } = useQuery({
    queryKey: ["reservas", "checkin", reservationId],
    queryFn: async () => {
      const { data, error } = await supabase.from("appointment")
        .select("id, status, checkin_token, checkin_dados, guest_document, arrival_time, vehicle_plate, vehicle_declined, customer_name, customer_phone, service_name, checkin_completed_at")
        .eq("id", reservationId).maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const history = useQuery({
    queryKey: ["reservas", "checkin-mensagens", reservationId],
    enabled: showHistory,
    queryFn: async () => {
      const { data, error } = await supabase.from("checkin_message")
        .select("id, role, content, created_at")
        .eq("appointment_id", reservationId).order("created_at").order("id").limit(300);
      if (error) throw error;
      return data ?? [];
    },
  });

  if (isLoading) {
    return (
      <div className="rounded-lg border p-4 space-y-3" aria-busy="true" aria-label="Carregando check-in digital">
        <Skeleton className="h-5 w-40" /><Skeleton className="h-9 w-full" /><Skeleton className="h-4 w-3/4" /><Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  if (isError || !r) return <p className="text-sm text-destructive">Não foi possível carregar os dados do check-in.</p>;

  const info = checkinInfo(r.status);
  const dados = parseCheckinDados(r.checkin_dados, r);
  const link = `${window.location.origin}/checkin/${r.checkin_token}`;
  const firstName = (r.customer_name ?? "").split(" ")[0] ?? "";
  const invite = `Olá${firstName ? `, ${firstName}` : ""}! Aqui é da ${SITE_NAME} 🌿\nEstamos muito felizes em receber você no ${r.service_name ?? "nosso espaço"}.\nPara agilizar a sua chegada, faça o check-in digital em poucos minutos por este link:\n${link}\nQualquer dúvida, é só chamar por aqui. Até breve!`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link de check-in copiado");
    } catch {
      toast.error("Não foi possível copiar o link");
    }
  };

  return (
    <section className="rounded-lg border p-4 space-y-4 text-sm" aria-labelledby="checkin-panel-title">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id="checkin-panel-title" className="font-semibold flex items-center gap-1.5"><Bot className="w-4 h-4 text-primary" /> Check-in Digital (IA)</h3>
        <Badge className={`${info.cls} border-0`}>{info.label}</Badge>
      </div>

      <div className="space-y-2">
        <p className="rounded-md bg-muted px-3 py-2 font-mono text-xs break-all" data-testid="checkin-link">{link}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="outline" onClick={copy}><Copy className="w-4 h-4 mr-1" /> Copiar link</Button>
          {r.customer_phone ? (
            <Button size="sm" asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
              <a href={whatsappLink(r.customer_phone, invite)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4 mr-1" /> Enviar no WhatsApp</a>
            </Button>
          ) : (
            <Button type="button" size="sm" disabled title="Reserva sem WhatsApp cadastrado"><MessageCircle className="w-4 h-4 mr-1" /> Enviar no WhatsApp</Button>
          )}
        </div>
      </div>

      <div>
        <p className="font-medium mb-2">Dados coletados pela IA</p>
        <dl className="space-y-1.5">
          <Row label="CPF/doc. do titular">{dados.document ?? none}</Row>
          <Row label="Acompanhantes">
            {dados.companions.length ? (
              <ul className="space-y-0.5">
                {dados.companions.map((c) => (
                  <li key={c.name}>{c.name} — {c.document ?? (c.no_document ? "sem documento" : "documento pendente")}</li>
                ))}
              </ul>
            ) : dados.companions_done ? "Sem acompanhantes" : none}
          </Row>
          <Row label="Chegada prevista">{dados.arrival_time ?? none}</Row>
          <Row label="Veículo">
            {dados.vehicle_plate
              ? `${dados.vehicle_plate}${dados.vehicle_model ? ` · ${dados.vehicle_model}` : ""}`
              : dados.vehicle_declined ? "Sem veículo" : none}
          </Row>
          {r.checkin_completed_at && <Row label="Concluído em">{format(parseISO(r.checkin_completed_at), "dd/MM/yyyy 'às' HH:mm")}</Row>}
        </dl>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" variant="outline" aria-expanded={showHistory} onClick={() => setShowHistory((v) => !v)}>
          <History className="w-4 h-4 mr-1" /> {showHistory ? "Ocultar histórico" : "Ver histórico da conversa"}
        </Button>
        {onOpenAssistant && (
          <Button type="button" size="sm" variant="outline" onClick={onOpenAssistant}><Sparkles className="w-4 h-4 mr-1 text-primary" /> Assistente IA</Button>
        )}
      </div>

      {showHistory && (
        <div className="rounded-md border bg-muted/40 p-3 max-h-64 overflow-y-auto space-y-2" role="log" aria-label="Histórico da conversa de check-in">
          {history.isLoading && <><Skeleton className="h-9 w-3/4" /><Skeleton className="h-9 w-2/3 ml-auto" /><Skeleton className="h-9 w-3/4" /></>}
          {history.isError && <p className="text-destructive">Não foi possível carregar o histórico.</p>}
          {history.data?.length === 0 && <p className="text-muted-foreground">O hóspede ainda não conversou com a IA nesta reserva.</p>}
          {history.data?.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex"}>
              <div className={`max-w-[85%] rounded-xl px-3 py-2 whitespace-pre-line ${m.role === "user" ? "bg-primary text-primary-foreground" : "bg-card border"}`}>
                <p>{m.content}</p>
                <p className="mt-1 text-[10px] opacity-70">{m.role === "user" ? "Hóspede" : "IA"} · {format(parseISO(m.created_at), "dd/MM HH:mm")}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
