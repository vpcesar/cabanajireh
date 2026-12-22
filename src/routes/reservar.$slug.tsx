import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { TreePine, CheckCircle2, Users, CalendarRange, Copy, MessageCircle } from "lucide-react";
import { format, addDays, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { quoteStay } from "@/lib/pricing";
import { formatBRL } from "@/lib/format";
import { whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/reservar/$slug")({
  head: () => ({
    meta: [
      { title: "Reservar — Cabanas Jireh | Chalés e lofts em Piraí-RJ" },
      {
        name: "description",
        content: "Escolha as datas, veja o valor total na hora e reserve direto com a Cabanas Jireh, sem taxas.",
      },
      { property: "og:title", content: "Reserve direto com a Cabanas Jireh" },
      { property: "og:description", content: "Chalés e lofts em Piraí-RJ. Reserva direta, pagamento por PIX." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ReservarPage,
});

const ymd = (d: Date) => format(d, "yyyy-MM-dd");
const TYPE_LABEL: Record<string, string> = { chale: "Chalé", loft: "Loft" };
const STEPS = ["Datas", "Acomodação", "Seus dados", "Confirmar"] as const;

function NotFound() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] text-center px-4">
      <div>
        <h1 className="text-2xl font-semibold">Página de reservas não encontrada</h1>
        <p className="text-muted-foreground mt-2">O link parece estar incorreto.</p>
        <Link to="/" className="text-primary underline text-sm mt-4 inline-block">
          Voltar ao início
        </Link>
      </div>
    </div>
  );
}

function ReservarPage() {
  const { slug } = Route.useParams();

  const companyQuery = useQuery({
    queryKey: ["public-company", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("company")
        .select("id,name,nome_fantasia,whatsapp,pix_key,pix_holder")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
    retry: false,
  });
  const company = companyQuery.data;

  const roomsQuery = useQuery({
    queryKey: ["public-rooms", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("service")
        .select("id,name,description,price,weekend_price,capacity,room_type,photos,amenities,rules")
        .eq("company_id", company!.id)
        .eq("active", true)
        .order("price");
      if (error) throw error;
      return data ?? [];
    },
  });

  // Só datas ocupadas: nenhum dado de outros hóspedes chega ao navegador
  const bookedQuery = useQuery({
    queryKey: ["public-booked", slug],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data, error } = await supabase.rpc("public_booked_ranges", { _slug: slug });
      if (error) throw error;
      return data ?? [];
    },
  });

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const tomorrow = useMemo(() => addDays(new Date(), 1), []);
  const [checkIn, setCheckIn] = useState(ymd(tomorrow));
  const [checkOut, setCheckOut] = useState(ymd(addDays(tomorrow, 2)));
  const [guests, setGuests] = useState(2);
  const [roomId, setRoomId] = useState("");
  const [nome, setNome] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [documento, setDocumento] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ total: number; nights: number; accommodation: string } | null>(null);

  const nights = quoteStay(checkIn, checkOut, 0).nights;
  const room = roomsQuery.data?.find((r) => r.id === roomId);
  const quote = room
    ? quoteStay(checkIn, checkOut, Number(room.price), room.weekend_price == null ? null : Number(room.weekend_price))
    : null;

  const isTaken = (id: string) =>
    (bookedQuery.data ?? []).some((b) => b.service_id === id && b.check_in < checkOut && b.check_out > checkIn);

  const submit = async () => {
    if (!room) return;
    setSubmitting(true);
    const { data, error } = await supabase.rpc("create_public_reservation", {
      _slug: slug,
      _service_id: room.id,
      _check_in: checkIn,
      _check_out: checkOut,
      _guests: guests,
      _name: nome,
      _phone: phone,
      _email: email,
      _document: documento,
    });
    setSubmitting(false);
    if (error) {
      bookedQuery.refetch();
      toast.error(error.message || "Não foi possível concluir a reserva.");
      return;
    }
    const res = data as { total: number; nights: number; accommodation: string };
    setDone({ total: Number(res.total), nights: res.nights, accommodation: res.accommodation });
  };

  if (companyQuery.isFetched && !company) return <NotFound />;
  if (!company)
    return <div className="min-h-screen flex items-center justify-center text-muted-foreground">Carregando…</div>;

  const displayName = company.nome_fantasia || company.name;
  const period = `${format(parseISO(checkIn), "dd/MM/yyyy")} a ${format(parseISO(checkOut), "dd/MM/yyyy")}`;

  const copyPix = async () => {
    try {
      await navigator.clipboard.writeText(company.pix_key ?? "");
      toast.success("Chave PIX copiada");
    } catch {
      toast.error("Não foi possível copiar. Selecione a chave e copie manualmente.");
    }
  };

  if (done) {
    const mensagem = `Olá! Tudo bem? Gostaria de confirmar minha reserva na Cabanas Jireh em Piraí.\n\nNome: ${nome}\nAcomodação: ${done.accommodation}\nPeríodo: ${checkIn} a ${checkOut} (${done.nights} noites)\nValor total: ${formatBRL(done.total)}\n\nComo faço para dar continuidade ao pagamento e garantir a minha data? 😊`;
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] px-4 py-10">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CheckCircle2 className="w-14 h-14 mx-auto text-primary" />
            <CardTitle className="mt-3">Reserva registrada!</CardTitle>
            <CardDescription>Ela fica pendente até recebermos o comprovante do PIX.</CardDescription>
          </CardHeader>
          <CardContent className="text-sm space-y-4">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Acomodação</span>
                <span className="font-medium">{done.accommodation}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Período</span>
                <span className="font-medium">{period}</span>
              </div>
              <div className="flex justify-between pt-2 border-t">
                <span>Total a pagar</span>
                <span className="font-bold text-lg text-primary">{formatBRL(done.total)}</span>
              </div>
            </div>
            {company.pix_key ? (
              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <p className="font-medium">PIX Copia e Cola</p>
                <p
                  data-testid="pix-key"
                  className="font-mono text-xs break-all bg-background border rounded-md p-2 select-all"
                >
                  {company.pix_key}
                </p>
                {company.pix_holder && <p className="text-xs text-muted-foreground">Titular: {company.pix_holder}</p>}
                <Button variant="outline" className="w-full" onClick={copyPix}>
                  <Copy className="w-4 h-4 mr-2" /> Copiar chave PIX
                </Button>
              </div>
            ) : (
              <p className="text-muted-foreground">Combine o pagamento com a gente pelo WhatsApp.</p>
            )}
            {company.whatsapp && (
              <Button asChild className="w-full bg-emerald-600 hover:bg-emerald-700 text-white">
                <a href={whatsappLink(company.whatsapp, mensagem)} target="_blank" rel="noopener noreferrer">
                  <MessageCircle className="w-4 h-4 mr-2" /> Enviar comprovante no WhatsApp
                </a>
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    );
  }

  const visibleRooms = (roomsQuery.data ?? []).filter((r) => r.capacity >= guests);

  return (
    <div className="min-h-screen bg-[var(--surface)]">
      <header className="bg-card border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <Link to="/" className="w-10 h-10 rounded-lg flex items-center justify-center bg-primary" aria-label="Início">
            <TreePine className="w-5 h-5 text-white" />
          </Link>
          <div>
            <h1 className="font-bold">{displayName}</h1>
            <p className="text-xs text-muted-foreground">Reserva direta · sem taxas de intermediários</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        <ol className="flex flex-wrap items-center gap-2 text-xs">
          {STEPS.map((label, i) => {
            const s = i + 1;
            return (
              <li key={label} className="flex items-center gap-2">
                <span
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                    step === s
                      ? "bg-primary text-primary-foreground"
                      : step > s
                        ? "bg-emerald-500 text-white"
                        : "bg-muted text-muted-foreground"
                  }`}
                >
                  {step > s ? "✓" : s}
                </span>
                <span className={step === s ? "font-semibold" : "text-muted-foreground"}>{label}</span>
                {i < STEPS.length - 1 && <span className="w-5 h-px bg-border" />}
              </li>
            );
          })}
        </ol>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarRange className="w-5 h-5" /> Quando você vem?
              </CardTitle>
              <CardDescription>Escolha as datas de check-in e check-out.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label htmlFor="rv-in">Check-in</Label>
                  <Input
                    id="rv-in"
                    type="date"
                    value={checkIn}
                    min={ymd(new Date())}
                    onChange={(e) => setCheckIn(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="rv-out">Check-out</Label>
                  <Input
                    id="rv-out"
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="rv-guests">Nº de hóspedes</Label>
                <Input
                  id="rv-guests"
                  type="number"
                  min={1}
                  max={20}
                  value={guests}
                  onChange={(e) => setGuests(parseInt(e.target.value) || 1)}
                />
              </div>
              {nights > 0 ? (
                <p className="text-sm text-muted-foreground">
                  {nights} {nights === 1 ? "noite" : "noites"} · {guests} {guests === 1 ? "hóspede" : "hóspedes"}
                </p>
              ) : (
                <p className="text-sm text-destructive">O check-out precisa ser depois do check-in.</p>
              )}
              <Button disabled={nights <= 0} onClick={() => setStep(2)} className="w-full">
                Ver acomodações disponíveis
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>
              ← Trocar datas
            </Button>
            {roomsQuery.isLoading && <p className="text-sm text-muted-foreground">Carregando acomodações…</p>}
            {!roomsQuery.isLoading && visibleRooms.length === 0 && (
              <Card>
                <CardContent className="py-6 text-sm text-muted-foreground text-center">
                  Nenhuma acomodação para {guests} hóspedes. Tente outro número de pessoas.
                </CardContent>
              </Card>
            )}
            {visibleRooms.map((r) => {
              const taken = isTaken(r.id);
              const q = quoteStay(
                checkIn,
                checkOut,
                Number(r.price),
                r.weekend_price == null ? null : Number(r.weekend_price),
              );
              return (
                <Card key={r.id} className={`overflow-hidden ${taken ? "opacity-60" : ""}`}>
                  <div className="grid sm:grid-cols-[200px_minmax(0,1fr)]">
                    {r.photos[0] ? (
                      <img
                        src={r.photos[0]}
                        alt={r.name}
                        loading="lazy"
                        className="w-full h-44 sm:h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-44 sm:h-full bg-primary/10 flex items-center justify-center">
                        <TreePine className="w-8 h-8 text-primary" />
                      </div>
                    )}
                    <CardContent className="p-4 space-y-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-semibold">{r.name}</h2>
                        {r.room_type && <Badge variant="outline">{TYPE_LABEL[r.room_type] ?? r.room_type}</Badge>}
                        {taken && <Badge variant="destructive">Indisponível nessas datas</Badge>}
                      </div>
                      {r.description && <p className="text-sm text-muted-foreground">{r.description}</p>}
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Users className="w-3 h-3" /> até {r.capacity} hóspedes
                      </p>
                      {r.amenities.length > 0 && (
                        <div className="flex flex-wrap gap-1">
                          {r.amenities.map((a) => (
                            <Badge key={a} variant="secondary" className="text-[10px]">
                              {a}
                            </Badge>
                          ))}
                        </div>
                      )}
                      <div className="flex flex-wrap items-end justify-between gap-3 pt-2">
                        <div className="text-xs text-muted-foreground">
                          <div>Diária: {formatBRL(Number(r.price))}</div>
                          {r.weekend_price != null && <div>Sexta a domingo: {formatBRL(Number(r.weekend_price))}</div>}
                          <div className="text-base font-bold text-primary mt-1">Total: {formatBRL(q.total)}</div>
                        </div>
                        <Button
                          disabled={taken}
                          onClick={() => {
                            setRoomId(r.id);
                            setStep(3);
                          }}
                        >
                          Escolher
                        </Button>
                      </div>
                    </CardContent>
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {step === 3 && room && quote && (
          <Card>
            <CardHeader>
              <CardTitle>Seus dados</CardTitle>
              <CardDescription>
                {room.name} · {quote.nights} {quote.nights === 1 ? "noite" : "noites"} · {formatBRL(quote.total)}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="rv-nome">Nome completo *</Label>
                <Input id="rv-nome" value={nome} maxLength={120} onChange={(e) => setNome(e.target.value)} />
              </div>
              <div>
                <Label htmlFor="rv-phone">WhatsApp *</Label>
                <Input
                  id="rv-phone"
                  value={phone}
                  maxLength={30}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="(24) 99999-9999"
                />
              </div>
              <div>
                <Label htmlFor="rv-email">E-mail</Label>
                <Input
                  id="rv-email"
                  type="email"
                  value={email}
                  maxLength={255}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div>
                <Label htmlFor="rv-doc">CPF</Label>
                <Input id="rv-doc" value={documento} maxLength={30} onChange={(e) => setDocumento(e.target.value)} />
              </div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>
                  Voltar
                </Button>
                <Button
                  disabled={nome.trim().length < 2 || phone.trim().length < 8}
                  onClick={() => setStep(4)}
                  className="flex-1"
                >
                  Continuar
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 4 && room && quote && (
          <Card>
            <CardHeader>
              <CardTitle>Confirmar reserva</CardTitle>
              <CardDescription>Revise antes de confirmar. O pagamento é por PIX na próxima tela.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Acomodação</span>
                <span className="font-medium">{room.name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Check-in</span>
                <span className="font-medium">{format(parseISO(checkIn), "EEEE, dd 'de' MMM", { locale: ptBR })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Check-out</span>
                <span className="font-medium">{format(parseISO(checkOut), "EEEE, dd 'de' MMM", { locale: ptBR })}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Hóspedes</span>
                <span className="font-medium">{guests}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Titular</span>
                <span className="font-medium">{nome}</span>
              </div>
              <div className="border-t pt-2 space-y-1">
                {quote.nights - quote.weekendNights > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>{quote.nights - quote.weekendNights} × diária normal</span>
                    <span>{formatBRL((quote.nights - quote.weekendNights) * Number(room.price))}</span>
                  </div>
                )}
                {quote.weekendNights > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>{quote.weekendNights} × diária de fim de semana</span>
                    <span>{formatBRL(quote.weekendNights * Number(room.weekend_price ?? room.price))}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Total</span>
                  <span className="font-bold text-lg text-primary">{formatBRL(quote.total)}</span>
                </div>
              </div>
              {room.rules && (
                <p className="text-xs text-muted-foreground whitespace-pre-line border-t pt-2">Regras: {room.rules}</p>
              )}
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(3)} disabled={submitting}>
                  Voltar
                </Button>
                <Button disabled={submitting} onClick={submit} className="flex-1">
                  {submitting ? "Reservando…" : "Confirmar reserva"}
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  );
}
