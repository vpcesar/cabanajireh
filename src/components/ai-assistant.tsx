import { useEffect, useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, MessageCircle, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { assistantAnswer, assistantGuestMessage, assistantSummary } from "@/lib/assistant.functions";
import type { AssistantResult, MessageKind } from "@/lib/assistant-types";
import { whatsappLink } from "@/lib/site";

const KINDS: Array<{ kind: MessageKind; label: string }> = [
  { kind: "cobranca", label: "Cobrança de PIX" },
  { kind: "boas_vindas", label: "Boas-vindas + como chegar" },
  { kind: "checkout", label: "Lembrete de check-out" },
  { kind: "avaliacao", label: "Pedido de avaliação" },
];

/** Resultado de IA: skeleton enquanto gera; texto editável com copiar e, se houver telefone, WhatsApp. */
function ResultBox({ pending, text, onChange, phone }: { pending: boolean; text: string; onChange: (v: string) => void; phone?: string | null }) {
  if (pending) {
    return (
      <div className="space-y-2" aria-busy="true" aria-label="Gerando resposta">
        <Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-11/12" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-2/3" />
      </div>
    );
  }
  if (!text) return null;
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success("Texto copiado");
    } catch {
      toast.error("Não foi possível copiar");
    }
  };
  return (
    <div className="space-y-2">
      <Textarea aria-label="Texto gerado pela IA" rows={9} value={text} onChange={(e) => onChange(e.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" size="sm" onClick={copy}><Copy className="w-4 h-4 mr-1" /> Copiar</Button>
        {phone && (
          <Button size="sm" asChild className="bg-emerald-600 hover:bg-emerald-700 text-white">
            <a href={whatsappLink(phone, text)} target="_blank" rel="noopener noreferrer"><MessageCircle className="w-4 h-4 mr-1" /> Abrir no WhatsApp</a>
          </Button>
        )}
      </div>
    </div>
  );
}

function useAssistantCall<T>(fn: (input: T) => Promise<AssistantResult>, onText: (t: string) => void, successMsg: string) {
  return useMutation({
    mutationFn: fn,
    onSuccess: (res) => {
      if (res.ok) { onText(res.text); toast.success(successMsg); }
      else toast.error(res.error);
    },
    onError: (e: any) => toast.error(e?.message?.includes("Unauthorized") ? "Sua sessão expirou. Entre novamente." : "Não foi possível falar com a IA."),
  });
}

export function AiAssistant({ companyId, openFor }: { companyId: string | undefined; openFor?: { id: string } | null }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState("resumo");
  const [summary, setSummary] = useState("");
  const [message, setMessage] = useState("");
  const [answer, setAnswer] = useState("");
  const [selected, setSelected] = useState("");
  const [question, setQuestion] = useState("");

  const summaryFn = useServerFn(assistantSummary);
  const messageFn = useServerFn(assistantGuestMessage);
  const answerFn = useServerFn(assistantAnswer);

  // Aberto a partir de uma reserva: já cai na aba de mensagens com ela selecionada
  useEffect(() => {
    if (openFor) { setSelected(openFor.id); setTab("mensagens"); setMessage(""); setOpen(true); }
  }, [openFor]);

  const { data: reservations = [], isLoading: loadingReservations } = useQuery({
    queryKey: ["reservas", "assistente", companyId],
    enabled: open && !!companyId,
    queryFn: async () => {
      const { data, error } = await supabase.from("appointment")
        .select("id, customer_name, customer_phone, service_name, check_in, status")
        .eq("company_id", companyId!).eq("is_block", false).not("check_in", "is", null)
        .order("check_in", { ascending: false }).order("id").limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });
  const current = reservations.find((r) => r.id === selected);

  const summarize = useAssistantCall((period: "hoje" | "semana") => summaryFn({ data: { period } }), setSummary, "Resumo pronto");
  const write = useAssistantCall(
    (kind: MessageKind) => messageFn({ data: { reservationId: selected, kind, origin: window.location.origin } }),
    setMessage, "Mensagem pronta",
  );
  const ask = useAssistantCall((q: string) => answerFn({ data: { question: q } }), setAnswer, "Sugestão pronta");

  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)}><Sparkles className="w-4 h-4 mr-1 text-primary" /> Assistente IA</Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-primary" /> Assistente IA</SheetTitle>
            <SheetDescription>Resumos, mensagens prontas e respostas com base nos dados da Cabanas Jireh. Revise antes de enviar.</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-6">
            <Tabs value={tab} onValueChange={setTab}>
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="resumo">Resumo</TabsTrigger>
                <TabsTrigger value="mensagens">Mensagens</TabsTrigger>
                <TabsTrigger value="duvidas">Dúvidas</TabsTrigger>
              </TabsList>

              <TabsContent value="resumo" className="space-y-4 pt-4">
                <p className="text-sm text-muted-foreground">Chegadas, saídas e pagamentos pendentes.</p>
                <div className="flex gap-2">
                  <Button type="button" disabled={summarize.isPending} onClick={() => summarize.mutate("hoje")}>Resumir hoje</Button>
                  <Button type="button" variant="outline" disabled={summarize.isPending} onClick={() => summarize.mutate("semana")}>Resumir a semana</Button>
                </div>
                <ResultBox pending={summarize.isPending} text={summary} onChange={setSummary} />
              </TabsContent>

              <TabsContent value="mensagens" className="space-y-4 pt-4">
                <div>
                  <Label>Reserva</Label>
                  {loadingReservations ? <Skeleton className="h-9 w-full" /> : (
                    <Select value={selected} onValueChange={(v) => { setSelected(v); setMessage(""); }}>
                      <SelectTrigger aria-label="Reserva"><SelectValue placeholder={reservations.length ? "Escolha a reserva" : "Nenhuma reserva"} /></SelectTrigger>
                      <SelectContent>
                        {reservations.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.customer_name} · {r.service_name} · {r.check_in ? format(parseISO(r.check_in), "dd/MM") : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {KINDS.map((k) => (
                    <Button key={k.kind} type="button" variant="outline" size="sm" disabled={!selected || write.isPending} onClick={() => write.mutate(k.kind)}>
                      {k.label}
                    </Button>
                  ))}
                </div>
                <ResultBox pending={write.isPending} text={message} onChange={setMessage} phone={current?.customer_phone} />
              </TabsContent>

              <TabsContent value="duvidas" className="space-y-4 pt-4">
                <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); if (question.trim().length >= 3) ask.mutate(question.trim()); }}>
                  <div>
                    <Label htmlFor="ai-question">Dúvida do hóspede</Label>
                    <Textarea id="ai-question" rows={3} maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)}
                      placeholder="Ex.: Aceitam pets? Qual o horário de check-in?" />
                  </div>
                  <Button type="submit" disabled={ask.isPending || question.trim().length < 3}>Sugerir resposta</Button>
                </form>
                <ResultBox pending={ask.isPending} text={answer} onChange={setAnswer} />
              </TabsContent>
            </Tabs>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
