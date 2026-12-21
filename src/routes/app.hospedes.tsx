import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { PageHeader } from "@/components/page-header";
import { DataTable } from "@/components/data-table";
import { FormDialog } from "@/components/form-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Plus, Pencil, Trash2, Eye, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { format, parseISO } from "date-fns";
import { formatBRL } from "@/lib/format";
import { isActiveStatus, statusInfo } from "@/lib/reservations";
import { whatsappLink } from "@/lib/site";

export const Route = createFileRoute("/app/hospedes")({
  head: () => ({ meta: [{ title: "Hóspedes — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: HospedesPage,
});

const emptyForm = { name: "", phone: "", email: "", document: "", notes: "" };

function HospedesPage() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [viewing, setViewing] = useState<any>(null);

  const { data: customers = [] } = useQuery({
    queryKey: ["customers", cid],
    enabled: !!cid,
    queryFn: async () => (await supabase.from("customer").select("*").eq("company_id", cid!).order("name").order("id")).data ?? [],
  });

  const { data: history = [] } = useQuery({
    queryKey: ["reservas", "hospede", viewing?.id],
    enabled: !!viewing?.id,
    queryFn: async () =>
      (await supabase.from("appointment").select("id, service_name, check_in, check_out, nights, price, status")
        .eq("customer_id", viewing.id).eq("is_block", false).order("check_in", { ascending: false })).data ?? [],
  });
  const stays = (history as any[]).filter((h) => isActiveStatus(h.status));
  const totalSpent = stays.reduce((s, h) => s + Number(h.price ?? 0), 0);

  const save = useMutation({
    mutationFn: async () => {
      if (!cid) throw new Error("Empresa não encontrada");
      const payload = {
        name: form.name.trim(), phone: form.phone.trim(),
        email: form.email || null, document: form.document || null, notes: form.notes || null,
      };
      const { error } = editing
        ? await supabase.from("customer").update(payload).eq("id", editing.id)
        : await supabase.from("customer").insert({ ...payload, company_id: cid });
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers", cid] }); setOpen(false); toast.success("Hóspede salvo"); },
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("customer").delete().eq("id", id);
      if (error) throw new Error(error.code === "23503" ? "Este hóspede tem reservas e não pode ser excluído." : error.message);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["customers", cid] }); toast.success("Removido"); },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Hóspedes"
        description="Cadastro, documentos e histórico de estadias"
        action={<Button onClick={() => { setEditing(null); setForm(emptyForm); setOpen(true); }}><Plus className="w-4 h-4 mr-1" /> Novo hóspede</Button>}
      />

      <DataTable
        data={customers as any[]}
        searchableKeys={["name", "phone", "email", "document"]}
        emptyMessage="Nenhum hóspede cadastrado ainda."
        columns={[
          { key: "name", header: "Nome" },
          { key: "phone", header: "WhatsApp" },
          { key: "email", header: "E-mail", render: (r) => r.email || "—" },
          { key: "document", header: "CPF/Documento", render: (r) => r.document || "—" },
          {
            key: "actions", header: "", className: "text-right",
            render: (r) => (
              <div className="flex gap-1 justify-end">
                <Button size="icon" variant="ghost" asChild>
                  <a href={whatsappLink(r.phone, `Olá ${r.name.split(" ")[0]}! Aqui é da Cabanas Jireh.`)} target="_blank" rel="noopener noreferrer" aria-label={`WhatsApp de ${r.name}`}>
                    <MessageCircle className="w-4 h-4" />
                  </a>
                </Button>
                <Button size="icon" variant="ghost" aria-label={`Ver histórico de ${r.name}`} onClick={() => setViewing(r)}><Eye className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Editar ${r.name}`} onClick={() => {
                  setEditing(r);
                  setForm({ name: r.name, phone: r.phone, email: r.email ?? "", document: r.document ?? "", notes: r.notes ?? "" });
                  setOpen(true);
                }}><Pencil className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Excluir ${r.name}`} onClick={() => { if (confirm("Excluir este hóspede?")) remove.mutate(r.id); }}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <FormDialog open={open} onOpenChange={setOpen} title={editing ? "Editar hóspede" : "Novo hóspede"}
        saving={save.isPending} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <div><Label htmlFor="hs-name">Nome *</Label><Input id="hs-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
        <div><Label htmlFor="hs-phone">WhatsApp *</Label><Input id="hs-phone" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
        <div><Label htmlFor="hs-email">E-mail</Label><Input id="hs-email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
        <div><Label htmlFor="hs-doc">CPF/Documento</Label><Input id="hs-doc" value={form.document} onChange={(e) => setForm({ ...form, document: e.target.value })} /></div>
        <div><Label htmlFor="hs-notes">Observações</Label><Input id="hs-notes" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
      </FormDialog>

      <Sheet open={!!viewing} onOpenChange={(o) => !o && setViewing(null)}>
        <SheetContent className="sm:max-w-lg overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{viewing?.name}</SheetTitle>
            <SheetDescription>
              {[viewing?.phone, viewing?.email, viewing?.document && `Doc.: ${viewing.document}`].filter(Boolean).join(" • ")}
            </SheetDescription>
          </SheetHeader>
          {viewing && (
            <div className="px-4 pb-6 space-y-4">
              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2 rounded bg-muted/40">
                  <p className="text-xs text-muted-foreground">Estadias</p>
                  <p className="font-semibold">{stays.length}</p>
                </div>
                <div className="p-2 rounded bg-muted/40">
                  <p className="text-xs text-muted-foreground">Total</p>
                  <p className="font-semibold">{formatBRL(totalSpent)}</p>
                </div>
              </div>
              <div>
                <h4 className="text-sm font-semibold mb-2">Histórico de reservas</h4>
                <div className="space-y-1.5">
                  {(history as any[]).length === 0 && <p className="text-sm text-muted-foreground">Sem reservas.</p>}
                  {(history as any[]).map((a) => (
                    <div key={a.id} className="flex justify-between gap-3 p-2 rounded border text-sm">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{a.service_name}</div>
                        <div className="text-xs text-muted-foreground">
                          {a.check_in ? format(parseISO(a.check_in), "dd/MM/yy") : "—"} → {a.check_out ? format(parseISO(a.check_out), "dd/MM/yy") : "—"} · {a.nights ?? "—"}n
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-xs font-medium">{formatBRL(Number(a.price ?? 0))}</div>
                        <Badge className={`${statusInfo(a.status).cls} border-0 text-[10px]`}>{statusInfo(a.status).label}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
