import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { TreePine, Send, Bot } from "lucide-react";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { statusInfo } from "@/lib/reservations";
import { whatsappLink } from "@/lib/site";

// Check-in por link individual. A conversa com IA será ligada aqui;
// a senha da fechadura nunca é devolvida por esta consulta pública.
export const Route = createFileRoute("/checkin/$token")({
  head: () => ({
    meta: [
      { title: "Check-in — Cabanas Jireh" },
      { name: "description", content: "Check-in online da sua reserva na Cabanas Jireh." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CheckinPage,
});

interface CheckinInfo {
  guest_first_name: string;
  accommodation: string;
  check_in: string;
  check_out: string;
  nights: number | null;
  guests: number | null;
  status: string;
  company_name: string;
  whatsapp: string | null;
}

function CheckinPage() {
  const { token } = Route.useParams();
  const { data, isLoading } = useQuery({
    queryKey: ["checkin", token],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_checkin_by_token", { _token: token });
      if (error) throw error;
      return (data as unknown as CheckinInfo | null) ?? null;
    },
  });

  if (isLoading) return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando…</div>;

  if (!data) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] text-center px-4">
        <div>
          <h1 className="text-2xl font-semibold">Link de check-in inválido</h1>
          <p className="text-muted-foreground mt-2">Confira o link recebido ou fale com a gente.</p>
          <Link to="/" className="text-primary underline text-sm mt-4 inline-block">Ir para o site</Link>
        </div>
      </div>
    );
  }

  const st = statusInfo(data.status);
  const greeting =
    data.status === "cancelada"
      ? `Olá, ${data.guest_first_name}. Esta reserva foi cancelada. Se precisar de ajuda, fale com a gente pelo WhatsApp.`
      : data.status === "pendente"
        ? `Olá, ${data.guest_first_name}! Sua reserva ainda aguarda a confirmação do pagamento. Assim que for confirmada, o check-in fica liberado por aqui.`
        : `Olá, ${data.guest_first_name}! Sua reserva no ${data.accommodation} está confirmada. Em breve você fará todo o check-in por esta conversa.`;

  return (
    <div className="min-h-screen bg-[var(--surface)] flex flex-col">
      <header className="bg-card border-b">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-primary"><TreePine className="w-5 h-5 text-white" /></div>
          <div className="min-w-0">
            <h1 className="font-bold truncate">{data.company_name}</h1>
            <p className="text-xs text-muted-foreground">Check-in online</p>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-6 space-y-4">
        <Card>
          <CardContent className="p-4 text-sm space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold">{data.accommodation}</span>
              <Badge className={`${st.cls} border-0`}>{st.label}</Badge>
            </div>
            <p className="text-muted-foreground">
              {format(parseISO(data.check_in), "dd 'de' MMM", { locale: ptBR })} → {format(parseISO(data.check_out), "dd 'de' MMM yyyy", { locale: ptBR })}
              {data.nights ? ` · ${data.nights} ${data.nights === 1 ? "noite" : "noites"}` : ""}
              {data.guests ? ` · ${data.guests} ${data.guests === 1 ? "hóspede" : "hóspedes"}` : ""}
            </p>
          </CardContent>
        </Card>

        <div className="flex gap-2 items-start">
          <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-primary" /></div>
          <div className="bg-card border rounded-2xl rounded-tl-sm px-4 py-3 text-sm max-w-[85%]">{greeting}</div>
        </div>

        {data.whatsapp && (
          <Button asChild variant="outline" className="w-full">
            <a href={whatsappLink(data.whatsapp, `Olá! Tenho uma dúvida sobre minha reserva no ${data.accommodation}.`)} target="_blank" rel="noopener noreferrer">
              Falar com a {data.company_name} no WhatsApp
            </a>
          </Button>
        )}
      </main>

      <footer className="border-t bg-card">
        <form className="max-w-2xl mx-auto px-4 py-3 flex gap-2" onSubmit={(e) => e.preventDefault()}>
          <Input disabled placeholder="O assistente de check-in estará disponível em breve" aria-label="Mensagem" />
          <Button type="submit" size="icon" disabled aria-label="Enviar"><Send className="w-4 h-4" /></Button>
        </form>
      </footer>
    </div>
  );
}
