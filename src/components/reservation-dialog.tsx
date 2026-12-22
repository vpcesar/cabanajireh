import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { addDays, format, parseISO } from "date-fns";
import { quoteStay } from "@/lib/pricing";
import { RESERVATION_STATUSES, STATUS_INFO } from "@/lib/reservations";
import { formatBRL } from "@/lib/format";
import { CheckinPanel } from "@/components/checkin-panel";

export interface RoomOption {
  id: string;
  name: string;
  price: number;
  weekend_price: number | null;
  capacity: number | null;
}

export interface ReservationDraft {
  id?: string;
  service_id?: string;
  check_in?: string;
  check_out?: string;
  is_block?: boolean;
  customer_name?: string | null;
  customer_phone?: string | null;
  guests?: number | null;
  price?: number | null;
  status?: string;
  notes?: string | null;
}

const emptyForm = {
  mode: "reserva" as "reserva" | "bloqueio",
  service_id: "",
  check_in: "",
  check_out: "",
  name: "",
  phone: "",
  guests: 2,
  price: "",
  status: "pendente",
  notes: "",
};

/** Criação/edição de reserva ou bloqueio manual de datas, usada no Calendário e em Reservas. */
export function ReservationDialog({
  open, onOpenChange, companyId, rooms, draft, onOpenAssistant,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  companyId: string;
  rooms: RoomOption[];
  draft: ReservationDraft | null;
  /** Abre o Assistente IA já na reserva em edição (quando a tela tem o assistente). */
  onOpenAssistant?: (reservationId: string) => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState(emptyForm);
  const [priceTouched, setPriceTouched] = useState(false);
  const editingId = draft?.id;

  useEffect(() => {
    if (!open) return;
    const today = format(new Date(), "yyyy-MM-dd");
    const ci = draft?.check_in ?? today;
    setForm({
      mode: draft?.is_block ? "bloqueio" : "reserva",
      service_id: draft?.service_id ?? rooms[0]?.id ?? "",
      check_in: ci,
      check_out: draft?.check_out ?? format(addDays(parseISO(ci), 1), "yyyy-MM-dd"),
      name: draft?.is_block ? "" : draft?.customer_name ?? "",
      phone: draft?.customer_phone ?? "",
      guests: draft?.guests ?? 2,
      price: draft?.price != null ? String(draft.price) : "",
      status: draft?.status ?? "pendente",
      notes: draft?.notes ?? "",
    });
    setPriceTouched(draft?.price != null);
  }, [open, draft, rooms]);

  const room = rooms.find((r) => r.id === form.service_id);
  const quote = useMemo(
    () => (room ? quoteStay(form.check_in, form.check_out, Number(room.price), room.weekend_price) : null),
    [room, form.check_in, form.check_out],
  );
  const isBlock = form.mode === "bloqueio";
  const price = priceTouched ? Number(form.price) || 0 : quote?.total ?? 0;

  const invalidate = () => {
    qc.invalidateQueries({ queryKey: ["reservas"] });
    qc.invalidateQueries({ queryKey: ["dashboard"] });
    qc.invalidateQueries({ queryKey: ["customers"] });
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!room) throw new Error("Escolha uma acomodação");
      if (!quote || quote.nights <= 0) throw new Error("O check-out precisa ser depois do check-in");

      let customerId: string | null = null;
      if (!isBlock) {
        const phone = form.phone.trim();
        const { data: existing } = await supabase.from("customer").select("id")
          .eq("company_id", companyId).eq("phone", phone).limit(1).maybeSingle();
        customerId = existing?.id ?? null;
        if (!customerId) {
          const { data: created, error } = await supabase.from("customer")
            .insert({ company_id: companyId, name: form.name.trim(), phone }).select("id").single();
          if (error) throw error;
          customerId = created.id;
        }
      }

      const payload = {
        company_id: companyId,
        service_id: room.id,
        service_name: room.name,
        customer_id: customerId,
        customer_name: isBlock ? "Bloqueio" : form.name.trim(),
        customer_phone: isBlock ? null : form.phone.trim(),
        check_in: form.check_in,
        check_out: form.check_out,
        nights: quote.nights,
        guests: isBlock ? null : form.guests,
        price: isBlock ? 0 : price,
        is_block: isBlock,
        status: (isBlock ? "confirmada" : form.status) as any,
        notes: form.notes || null,
        scheduled_at: new Date(`${form.check_in}T14:00:00`).toISOString(),
      };
      if (editingId) {
        const { error } = await supabase.from("appointment").update(payload).eq("id", editingId);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("appointment").insert({ ...payload, source: "interno" });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      invalidate();
      onOpenChange(false);
      toast.success(isBlock ? "Datas bloqueadas" : "Reserva salva");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("appointment").delete().eq("id", editingId!);
      if (error) throw error;
    },
    onSuccess: () => { invalidate(); onOpenChange(false); toast.success("Removido"); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={editingId ? (isBlock ? "Editar bloqueio" : "Editar reserva") : isBlock ? "Bloquear datas" : "Nova reserva"}
      saving={save.isPending}
      onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
    >
      {!editingId && (
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant={isBlock ? "outline" : "default"} onClick={() => setForm({ ...form, mode: "reserva" })}>Reserva</Button>
          <Button type="button" variant={isBlock ? "default" : "outline"} onClick={() => setForm({ ...form, mode: "bloqueio" })}>Bloqueio de datas</Button>
        </div>
      )}
      <div>
        <Label>Acomodação</Label>
        <Select value={form.service_id} onValueChange={(v) => setForm({ ...form, service_id: v })}>
          <SelectTrigger aria-label="Acomodação"><SelectValue placeholder="Escolha" /></SelectTrigger>
          <SelectContent>
            {rooms.map((r) => <SelectItem key={r.id} value={r.id}>{r.name}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div><Label htmlFor="rd-in">Check-in</Label><Input id="rd-in" type="date" required value={form.check_in} onChange={(e) => setForm({ ...form, check_in: e.target.value })} /></div>
        <div><Label htmlFor="rd-out">Check-out</Label><Input id="rd-out" type="date" required value={form.check_out} onChange={(e) => setForm({ ...form, check_out: e.target.value })} /></div>
      </div>
      {!isBlock && (
        <>
          <div><Label htmlFor="rd-name">Nome do hóspede *</Label><Input id="rd-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label htmlFor="rd-phone">WhatsApp *</Label><Input id="rd-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label htmlFor="rd-guests">Nº de hóspedes</Label><Input id="rd-guests" type="number" min={1} value={form.guests} onChange={(e) => setForm({ ...form, guests: parseInt(e.target.value) || 1 })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label htmlFor="rd-price">Valor total (R$)</Label>
              <Input id="rd-price" type="number" step="0.01" min={0} value={priceTouched ? form.price : String(price)}
                onChange={(e) => { setPriceTouched(true); setForm({ ...form, price: e.target.value }); }} />
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v })}>
                <SelectTrigger aria-label="Status"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {RESERVATION_STATUSES.map((s) => <SelectItem key={s} value={s}>{STATUS_INFO[s]?.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          {quote && quote.nights > 0 && (
            <p className="text-xs text-muted-foreground">
              {quote.nights} {quote.nights === 1 ? "noite" : "noites"}
              {quote.weekendNights > 0 && ` (${quote.weekendNights} de fim de semana)`} · valor calculado: {formatBRL(quote.total)}
            </p>
          )}
        </>
      )}
      <div><Label htmlFor="rd-notes">{isBlock ? "Motivo do bloqueio" : "Observações"}</Label><Input id="rd-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      {editingId && !isBlock && (
        <CheckinPanel reservationId={editingId} {...(onOpenAssistant ? { onOpenAssistant: () => onOpenAssistant(editingId) } : {})} />
      )}
      {editingId && (
        <Button type="button" variant="ghost" className="text-destructive justify-start px-0"
          onClick={() => { if (confirm(isBlock ? "Remover este bloqueio?" : "Excluir esta reserva?")) remove.mutate(); }}>
          {isBlock ? "Remover bloqueio" : "Excluir reserva"}
        </Button>
      )}
    </FormDialog>
  );
}
