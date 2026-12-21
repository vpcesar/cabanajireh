import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { BedDouble, CheckCircle2, Users, CalendarRange } from "lucide-react";
import { format, addDays, differenceInCalendarDays, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";

export const Route = createFileRoute("/reservar/$slug")({
  component: ReservarPage,
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] text-center px-4">
      <div>
        <h1 className="text-2xl font-semibold">Pousada não encontrada</h1>
        <p className="text-muted-foreground mt-2">O link parece estar incorreto.</p>
      </div>
    </div>
  ),
});

const formatBRL = (n: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);

const ymd = (d: Date) => format(d, "yyyy-MM-dd");

function ReservarPage() {
  const { slug } = Route.useParams();

  const companyQuery = useQuery({
    queryKey: ["public-company", slug],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("company")
        .select("id,name,nome_fantasia,logo_url,primary_color,whatsapp,endereco")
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
        .select("id,name,description,price,capacity,room_type,category_id")
        .eq("company_id", company!.id)
        .eq("active", true)
        .order("price");
      if (error) return [];
      return data ?? [];
    },
  });

  const proQuery = useQuery({
    queryKey: ["public-pros", company?.id],
    enabled: !!company?.id,
    queryFn: async () => {
      const { data } = await supabase
        .from("professional")
        .select("id,name")
        .eq("company_id", company!.id)
        .eq("active", true)
        .limit(1)
        .maybeSingle();
      return data;
    },
  });

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const tomorrow = useMemo(() => addDays(new Date(), 1), []);
  const [checkIn, setCheckIn] = useState<string>(ymd(tomorrow));
  const [checkOut, setCheckOut] = useState<string>(ymd(addDays(tomorrow, 2)));
  const [roomId, setRoomId] = useState<string>("");
  const [guests, setGuests] = useState<number>(2);
  const [nome, setNome] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [confirmed, setConfirmed] = useState<string | null>(null);

  const nights = useMemo(() => {
    try {
      const n = differenceInCalendarDays(parseISO(checkOut), parseISO(checkIn));
      return n > 0 ? n : 0;
    } catch { return 0; }
  }, [checkIn, checkOut]);

  // Reservas existentes que se sobrepõem ao período
  const overlapQuery = useQuery({
    queryKey: ["public-overlap", company?.id, checkIn, checkOut],
    enabled: !!company?.id && nights > 0,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("appointment")
        .select("service_id, check_in, check_out, status")
        .eq("company_id", company!.id)
        .not("status", "in", "(cancelado,faltou)")
        .not("check_in", "is", null)
        .lt("check_in", checkOut)
        .gt("check_out", checkIn);
      if (error) return [];
      return data ?? [];
    },
  });

  const unavailableRoomIds = useMemo(() => {
    const set = new Set<string>();
    (overlapQuery.data ?? []).forEach((r: any) => set.add(r.service_id));
    return set;
  }, [overlapQuery.data]);

  const room = useMemo(
    () => roomsQuery.data?.find((r: any) => r.id === roomId),
    [roomsQuery.data, roomId]
  );

  const total = room ? Number(room.price) * nights : 0;

  const companyMissing = companyQuery.isFetched && !company;

  const submit = async () => {
    if (!company || !room || nights <= 0) return;
    const pro = proQuery.data;
    if (!pro) {
      toast.error("Pousada sem equipe configurada. Avise o anfitrião.");
      return;
    }
    setSubmitting(true);
    try {
      // cliente
      const { data: existingCustomer } = await supabase
        .from("customer")
        .select("id")
        .eq("company_id", company.id)
        .eq("phone", phone)
        .maybeSingle();
      let customerId = existingCustomer?.id;
      if (!customerId) {
        const { data: nc, error: cErr } = await supabase
          .from("customer").insert({ company_id: company.id, name: nome, phone }).select("id").single();
        if (cErr) { setSubmitting(false); toast.error("Erro ao criar hóspede: " + cErr.message); return; }
        customerId = nc.id;
      }
      // scheduled_at = check-in 14:00 (compat com legado)
      const sched = new Date(checkIn + "T14:00:00");
      const { data: appt, error: aErr } = await supabase
        .from("appointment").insert({
          company_id: company.id,
          customer_id: customerId,
          professional_id: pro.id,
          service_id: room.id,
          customer_name: nome,
          customer_phone: phone,
          professional_name: pro.name,
          service_name: room.name,
          price: total,
          scheduled_at: sched.toISOString(),
          check_in: checkIn,
          check_out: checkOut,
          nights,
          source: "online",
          status: "agendado",
          notes: `Hóspedes: ${guests}${email ? " · " + email : ""}`,
        })
        .select("id").single();
      if (aErr) {
        setSubmitting(false);
        if (aErr.message?.includes("reservado") || (aErr as any).code === "P0001") {
          overlapQuery.refetch();
          toast.error("Esse quarto acabou de ser reservado, escolha outro ou outras datas");
          return;
        }
        toast.error("Erro ao reservar: " + aErr.message);
        return;
      }
      setSubmitting(false);
      setConfirmed(appt.id);
      toast.success("Reserva confirmada!");
    } catch (e: any) {
      setSubmitting(false);
      toast.error("Erro inesperado: " + (e?.message ?? e));
    }
  };

  if (companyMissing) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] text-center px-4">
        <div>
          <h1 className="text-2xl font-semibold">Pousada não encontrada</h1>
          <p className="text-muted-foreground mt-2">O link parece estar incorreto.</p>
        </div>
      </div>
    );
  }

  if (!company) {
    return <div className="min-h-screen flex items-center justify-center">Carregando…</div>;
  }

  const brand = company.primary_color || "#0E7490";

  if (confirmed) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <Card className="max-w-md w-full">
          <CardHeader className="text-center">
            <CheckCircle2 className="w-16 h-16 mx-auto" style={{ color: brand }} />
            <CardTitle className="mt-3">Reserva confirmada!</CardTitle>
            <CardDescription>Enviamos a confirmação. Esperamos você!</CardDescription>
          </CardHeader>
          <CardContent className="text-sm space-y-2">
            <div className="flex justify-between"><span className="text-muted-foreground">Quarto</span><span className="font-medium">{room?.name}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Check-in</span><span className="font-medium">{format(parseISO(checkIn), "dd 'de' MMM", { locale: ptBR })}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Check-out</span><span className="font-medium">{format(parseISO(checkOut), "dd 'de' MMM", { locale: ptBR })}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Noites</span><span className="font-medium">{nights}</span></div>
            <div className="flex justify-between pt-2 border-t"><span>Total</span><span className="font-bold">{formatBRL(total)}</span></div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-white border-b">
        <div className="max-w-3xl mx-auto px-4 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: brand }}>
            <BedDouble className="w-5 h-5 text-white" />
          </div>
          <div>
            <h1 className="font-bold">{company.nome_fantasia || company.name}</h1>
            <p className="text-xs text-muted-foreground">Reserva online</p>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-6 space-y-4">
        {/* Stepper */}
        <div className="flex items-center gap-2 text-xs">
          {["Datas", "Quarto", "Hóspede", "Confirmar"].map((label, i) => {
            const s = (i + 1) as 1 | 2 | 3 | 4;
            const active = step === s;
            const done = step > s;
            return (
              <div key={label} className="flex items-center gap-2">
                <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                  active ? "text-white" : done ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-500"
                }`} style={active ? { backgroundColor: brand } : {}}>
                  {done ? "✓" : s}
                </div>
                <span className={active ? "font-semibold" : "text-muted-foreground"}>{label}</span>
                {i < 3 && <div className="w-6 h-px bg-slate-200" />}
              </div>
            );
          })}
        </div>

        {step === 1 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2"><CalendarRange className="w-5 h-5" /> Quando você vem?</CardTitle>
              <CardDescription>Escolha as datas de check-in e check-out.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label>Check-in</Label>
                  <Input type="date" value={checkIn} min={ymd(new Date())} onChange={(e) => setCheckIn(e.target.value)} />
                </div>
                <div>
                  <Label>Check-out</Label>
                  <Input type="date" value={checkOut} min={ymd(addDays(parseISO(checkIn), 1))} onChange={(e) => setCheckOut(e.target.value)} />
                </div>
              </div>
              <div>
                <Label>Nº de hóspedes</Label>
                <Input type="number" min={1} max={10} value={guests} onChange={(e) => setGuests(parseInt(e.target.value) || 1)} />
              </div>
              {nights > 0 && (
                <p className="text-sm text-muted-foreground">
                  {nights} {nights === 1 ? "noite" : "noites"} · {guests} {guests === 1 ? "hóspede" : "hóspedes"}
                </p>
              )}
              <Button disabled={nights <= 0} onClick={() => setStep(2)} style={{ backgroundColor: brand }} className="w-full text-white">
                Ver quartos disponíveis
              </Button>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <div className="space-y-3">
            <Button variant="ghost" size="sm" onClick={() => setStep(1)}>← Trocar datas</Button>
            {roomsQuery.isLoading && <p className="text-sm text-muted-foreground">Carregando quartos…</p>}
            {!roomsQuery.isLoading && (roomsQuery.data ?? []).filter((r: any) => r.capacity == null || r.capacity >= guests).length === 0 && (
              <Card><CardContent className="py-6 text-sm text-muted-foreground text-center">Nenhum quarto cadastrado.</CardContent></Card>
            )}
            <div className="grid gap-3">
              {(roomsQuery.data ?? [])
                .filter((r: any) => r.capacity == null || r.capacity >= guests)
                .map((r: any) => {
                  const taken = unavailableRoomIds.has(r.id);
                  return (
                    <Card key={r.id} className={taken ? "opacity-50" : "hover:shadow-md transition cursor-pointer"} onClick={() => !taken && (setRoomId(r.id), setStep(3))}>
                      <CardContent className="py-4 flex items-center gap-4">
                        <div className="w-14 h-14 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: "var(--brand-light)" }}>
                          <BedDouble className="w-6 h-6" style={{ color: brand }} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-semibold truncate">{r.name}</p>
                            {taken && <Badge variant="destructive">Indisponível</Badge>}
                          </div>
                          {r.description && <p className="text-xs text-muted-foreground truncate">{r.description}</p>}
                          {r.capacity && (
                            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Users className="w-3 h-3" /> até {r.capacity} hóspedes
                            </p>
                          )}
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-lg font-bold" style={{ color: brand }}>{formatBRL(Number(r.price))}</div>
                          <div className="text-[10px] text-muted-foreground">por noite</div>
                          {nights > 0 && (
                            <div className="text-xs mt-1">Total: {formatBRL(Number(r.price) * nights)}</div>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
            </div>
          </div>
        )}

        {step === 3 && room && (
          <Card>
            <CardHeader>
              <CardTitle>Seus dados</CardTitle>
              <CardDescription>{room.name} · {nights} {nights === 1 ? "noite" : "noites"} · {formatBRL(total)}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div><Label>Nome completo *</Label><Input value={nome} onChange={(e) => setNome(e.target.value)} /></div>
              <div><Label>WhatsApp *</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(48) 99999-9999" /></div>
              <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(2)}>Voltar</Button>
                <Button disabled={!nome || !phone} onClick={() => setStep(4)} style={{ backgroundColor: brand }} className="flex-1 text-white">Continuar</Button>
              </div>
            </CardContent>
          </Card>
        )}

        {step === 4 && room && (
          <Card>
            <CardHeader>
              <CardTitle>Confirmar reserva</CardTitle>
              <CardDescription>Revise antes de confirmar.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Quarto</span><span className="font-medium">{room.name}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Check-in</span><span className="font-medium">{format(parseISO(checkIn), "dd 'de' MMM yyyy", { locale: ptBR })}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Check-out</span><span className="font-medium">{format(parseISO(checkOut), "dd 'de' MMM yyyy", { locale: ptBR })}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Noites</span><span className="font-medium">{nights}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Hóspedes</span><span className="font-medium">{guests}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Hóspede titular</span><span className="font-medium">{nome}</span></div>
              <div className="flex justify-between pt-2 border-t"><span>Total</span><span className="font-bold text-lg" style={{ color: brand }}>{formatBRL(total)}</span></div>
              <div className="flex gap-2 pt-2">
                <Button variant="outline" onClick={() => setStep(3)} disabled={submitting}>Voltar</Button>
                <Button disabled={submitting} onClick={submit} style={{ backgroundColor: brand }} className="flex-1 text-white">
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
