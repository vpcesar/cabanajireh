import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TreePine, Send, Bot, KeyRound, Copy, ScrollText } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { statusInfo } from "@/lib/reservations";
import { whatsappLink } from "@/lib/site";
import { getCheckinAccess, sendCheckinMessage } from "@/lib/checkin.functions";
import { confirmedGreeting, formatFirstName, pendingGreeting } from "@/lib/checkin-rules";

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
interface ChatMessage { role: "user" | "assistant"; content: string }
interface Access { rules: string | null; lockCode: string | null }

function greetingFor(info: CheckinInfo): string {
  const firstName = formatFirstName(info.guest_first_name);
  switch (info.status) {
    case "pendente":
      return pendingGreeting(firstName);
    case "confirmada":
      return confirmedGreeting(firstName, info.accommodation);
    case "checkin_concluido":
      return `Olá, ${firstName}! Seu check-in já está concluído. As regras e a senha de acesso estão logo abaixo.`;
    default:
      return `Olá, ${firstName}. Esta reserva não está ativa. Se precisar de ajuda, fale com a gente pelo WhatsApp.`;
  }
}

function CheckinPage() {
  const { token } = Route.useParams();
  const qc = useQueryClient();
  const sendFn = useServerFn(sendCheckinMessage);
  const accessFn = useServerFn(getCheckinAccess);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [access, setAccess] = useState<Access | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["checkin", token],
    retry: false,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("get_checkin_by_token", { _token: token });
      if (error) throw error;
      return (data as unknown as CheckinInfo | null) ?? null;
    },
  });

  // Check-in já concluído: busca regras e senha (o servidor só devolve nesse status)
  const savedAccess = useQuery({
    queryKey: ["checkin-access", token],
    enabled: data?.status === "checkin_concluido",
    retry: false,
    queryFn: () => accessFn({ data: { token } }),
  });

  useEffect(() => {
    if (data && messages.length === 0) {
      setStatus(data.status);
      setMessages([{ role: "assistant", content: greetingFor(data) }]);
    }
  }, [data, messages.length]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, access]);

  const send = useMutation({
    mutationFn: (message: string) => sendFn({ data: { token, message, history: messages.slice(-12) } }),
    onSuccess: (res) => {
      setMessages((m) => [...m, { role: "assistant", content: res.reply }]);
      setStatus(res.status);
      if (res.access) {
        setAccess(res.access);
        toast.success("Check-in concluído!");
        qc.invalidateQueries({ queryKey: ["checkin", token] });
      }
      if (!res.ok) toast.error("Não consegui processar sua mensagem. Tente novamente.");
    },
    onError: () => {
      setMessages((m) => [...m, { role: "assistant", content: "Tive um problema para responder agora. Pode enviar de novo?" }]);
      toast.error("Falha ao enviar a mensagem.");
    },
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || send.isPending) return;
    setMessages((m) => [...m, { role: "user", content: text }]);
    setDraft("");
    send.mutate(text);
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[var(--surface)] p-4" aria-busy="true" aria-label="Carregando check-in">
        <div className="max-w-2xl mx-auto space-y-4">
          <Skeleton className="h-14 w-full" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-16 w-3/4" />
        </div>
      </div>
    );
  }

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

  const currentStatus = status ?? data.status;
  const st = statusInfo(currentStatus);
  const statusLabel = currentStatus === "pendente" ? "Em confirmação" : st.label;
  const checkInLabel = format(parseISO(data.check_in), "dd 'de' MMM", { locale: ptBR });
  const checkOutLabel = format(parseISO(data.check_out), "dd 'de' MMM yyyy", { locale: ptBR });
  const shownAccess = access ?? savedAccess.data ?? null;
  const canChat = currentStatus === "confirmada";

  const copyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success("Senha copiada");
    } catch {
      toast.error("Não foi possível copiar a senha");
    }
  };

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
              <Badge className={`${st.cls} border-0`}>{statusLabel}</Badge>
            </div>
            <p className="text-muted-foreground">
              {checkInLabel} → {checkOutLabel}
              {data.nights ? ` · ${data.nights} ${data.nights === 1 ? "noite" : "noites"}` : ""}
              {data.guests ? ` · ${data.guests} ${data.guests === 1 ? "hóspede" : "hóspedes"}` : ""}
            </p>
          </CardContent>
        </Card>

        <div className="space-y-3" role="log" aria-live="polite" aria-label="Conversa de check-in">
          {messages.map((m, i) =>
            m.role === "assistant" ? (
              <div key={i} className="flex gap-2 items-start">
                <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-primary" /></div>
                <div className="bg-card border rounded-2xl rounded-tl-sm px-4 py-3 text-sm max-w-[85%] whitespace-pre-line">{m.content}</div>
              </div>
            ) : (
              <div key={i} className="flex justify-end">
                <div className="bg-primary text-primary-foreground rounded-2xl rounded-tr-sm px-4 py-3 text-sm max-w-[85%] whitespace-pre-line">{m.content}</div>
              </div>
            ),
          )}
          {send.isPending && (
            <div className="flex gap-2 items-start" aria-label="Assistente digitando">
              <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center shrink-0"><Bot className="w-4 h-4 text-primary" /></div>
              <Skeleton className="h-11 w-48 rounded-2xl" />
            </div>
          )}
        </div>

        {savedAccess.isLoading && <Skeleton className="h-32 w-full" />}
        {shownAccess && (
          <Card className="border-primary/40" data-testid="checkin-access">
            <CardContent className="p-4 space-y-4 text-sm">
              {shownAccess.rules && (
                <div>
                  <p className="font-semibold flex items-center gap-1.5"><ScrollText className="w-4 h-4 text-primary" /> Regras da acomodação</p>
                  <p className="text-muted-foreground whitespace-pre-line mt-1">{shownAccess.rules}</p>
                </div>
              )}
              <div>
                <p className="font-semibold flex items-center gap-1.5"><KeyRound className="w-4 h-4 text-primary" /> Senha de acesso</p>
                {shownAccess.lockCode ? (
                  <div className="flex items-center gap-3 mt-2">
                    <span data-testid="lock-code" className="font-mono text-2xl font-bold tracking-widest select-all">{shownAccess.lockCode}</span>
                    <Button type="button" size="sm" variant="outline" onClick={() => copyCode(shownAccess.lockCode!)}><Copy className="w-4 h-4 mr-1" /> Copiar</Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground mt-1">A senha será enviada pela nossa equipe no WhatsApp.</p>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {data.whatsapp && (
          <Button asChild variant="outline" className="w-full">
            <a href={whatsappLink(data.whatsapp, `Olá! Estou acessando o link de check-in da minha reserva na Cabanas Jireh (${data.accommodation}, ${checkInLabel} a ${checkOutLabel}) e gostaria de confirmar a liberação para enviar os dados dos hóspedes.`)} target="_blank" rel="noopener noreferrer">
              Falar sobre meu check-in no WhatsApp
            </a>
          </Button>
        )}
        <div ref={endRef} />
      </main>

      <footer className="border-t bg-card sticky bottom-0">
        <form className="max-w-2xl mx-auto px-4 py-3 flex gap-2" onSubmit={submit}>
          <Input
            value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={1000}
            disabled={!canChat || send.isPending} aria-label="Mensagem"
            placeholder={canChat ? "Escreva sua resposta…" : currentStatus === "pendente" ? "Disponível quando a reserva estiver confirmada" : "Check-in encerrado"}
          />
          <Button type="submit" size="icon" disabled={!canChat || send.isPending || !draft.trim()} aria-label="Enviar"><Send className="w-4 h-4" /></Button>
        </form>
      </footer>
    </div>
  );
}
