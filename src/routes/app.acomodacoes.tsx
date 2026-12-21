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
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Plus, Pencil, Trash2, X, Lock, ImagePlus } from "lucide-react";
import { toast } from "sonner";
import { formatBRL } from "@/lib/format";

export const Route = createFileRoute("/app/acomodacoes")({
  head: () => ({ meta: [{ title: "Acomodações — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: AcomodacoesPage,
});

const TYPE_LABEL: Record<string, string> = { chale: "Chalé", loft: "Loft" };
const BUCKET = "accommodation-photos";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

const emptyForm = {
  name: "", room_type: "chale", capacity: 2, price: 0, weekend_price: "" as string,
  description: "", amenities: "", rules: "", photos: [] as string[], active: true,
  ical_url: "", lock_code: "",
};

function AcomodacoesPage() {
  const { data: company } = useCurrentCompany();
  const cid = company?.id;
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<any>(null);
  const [form, setForm] = useState(emptyForm);
  const [uploading, setUploading] = useState(false);

  const { data = [] } = useQuery({
    queryKey: ["accommodations", cid],
    enabled: !!cid,
    queryFn: async () => (await supabase.from("service").select("*").eq("company_id", cid!).order("name")).data ?? [],
  });

  const openNew = () => { setEditing(null); setForm(emptyForm); setOpen(true); };

  const openEdit = async (r: any) => {
    setEditing(r);
    // Senha e link iCal ficam em tabela separada, só para a equipe logada
    const { data: secret } = await supabase.from("accommodation_secrets")
      .select("lock_code, ical_url").eq("service_id", r.id).maybeSingle();
    setForm({
      name: r.name, room_type: r.room_type ?? "chale", capacity: r.capacity ?? 2, price: Number(r.price),
      weekend_price: r.weekend_price == null ? "" : String(r.weekend_price),
      description: r.description ?? "", amenities: (r.amenities ?? []).join(", "), rules: r.rules ?? "",
      photos: r.photos ?? [], active: r.active,
      ical_url: secret?.ical_url ?? "", lock_code: secret?.lock_code ?? "",
    });
    setOpen(true);
  };

  const uploadPhotos = async (files: FileList | null) => {
    if (!files || !cid) return;
    setUploading(true);
    try {
      const urls: string[] = [];
      for (const file of Array.from(files)) {
        const ext = file.name.split(".").pop() ?? "jpg";
        const path = `${cid}/${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
        if (error) throw error;
        const { data: signed, error: signErr } = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
        if (signErr) throw signErr;
        urls.push(signed.signedUrl);
      }
      setForm((f) => ({ ...f, photos: [...f.photos, ...urls] }));
    } catch (e: any) {
      toast.error("Não foi possível enviar a foto: " + e.message);
    } finally {
      setUploading(false);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      if (!cid) throw new Error("Empresa não encontrada");
      const payload = {
        name: form.name.trim(),
        room_type: form.room_type,
        capacity: form.capacity,
        price: form.price,
        weekend_price: form.weekend_price === "" ? null : Number(form.weekend_price),
        description: form.description || null,
        amenities: form.amenities.split(",").map((a) => a.trim()).filter(Boolean),
        rules: form.rules || null,
        photos: form.photos,
        active: form.active,
      };
      let id = editing?.id as string | undefined;
      if (id) {
        const { error } = await supabase.from("service").update(payload).eq("id", id);
        if (error) throw error;
      } else {
        const { data: created, error } = await supabase.from("service")
          .insert({ ...payload, company_id: cid }).select("id").single();
        if (error) throw error;
        id = created.id;
      }
      const { error: secErr } = await supabase.from("accommodation_secrets").upsert({
        service_id: id!, company_id: cid,
        lock_code: form.lock_code || null, ical_url: form.ical_url || null,
      });
      if (secErr) throw secErr;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accommodations", cid] });
      qc.invalidateQueries({ queryKey: ["rooms", cid] });
      setOpen(false);
      toast.success("Acomodação salva");
    },
    onError: (e: any) => toast.error(e.message),
  });

  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("service").delete().eq("id", id);
      if (error) throw new Error(error.code === "23503" ? "Há reservas nesta acomodação. Desative-a em vez de excluir." : error.message);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["accommodations", cid] });
      qc.invalidateQueries({ queryKey: ["rooms", cid] });
      toast.success("Removida");
    },
    onError: (e: any) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Acomodações"
        description="Chalés e lofts, diárias, fotos e regras"
        action={<Button onClick={openNew}><Plus className="w-4 h-4 mr-1" /> Nova acomodação</Button>}
      />
      <DataTable
        data={data as any[]}
        searchableKeys={["name"]}
        emptyMessage="Nenhuma acomodação cadastrada ainda."
        columns={[
          {
            key: "name", header: "Acomodação",
            render: (r) => (
              <div className="flex items-center gap-3">
                {r.photos?.[0]
                  ? <img src={r.photos[0]} alt="" className="w-12 h-12 rounded-md object-cover" loading="lazy" />
                  : <div className="w-12 h-12 rounded-md bg-muted" />}
                <span className="font-medium">{r.name}</span>
              </div>
            ),
          },
          { key: "room_type", header: "Tipo", render: (r) => TYPE_LABEL[r.room_type] ?? "—" },
          { key: "capacity", header: "Capacidade", render: (r) => `${r.capacity} hósp.` },
          { key: "price", header: "Diária", render: (r) => formatBRL(r.price) },
          { key: "weekend_price", header: "Fim de semana", render: (r) => (r.weekend_price == null ? "—" : formatBRL(r.weekend_price)) },
          {
            key: "active", header: "Status",
            render: (r) => r.active
              ? <Badge className="bg-emerald-100 text-emerald-800 border-0">Ativa</Badge>
              : <Badge variant="secondary">Inativa</Badge>,
          },
          {
            key: "actions", header: "", className: "text-right",
            render: (r) => (
              <div className="flex gap-1 justify-end">
                <Button size="icon" variant="ghost" aria-label={`Editar ${r.name}`} onClick={() => openEdit(r)}><Pencil className="w-4 h-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={`Excluir ${r.name}`} onClick={() => { if (confirm("Excluir esta acomodação?")) remove.mutate(r.id); }}>
                  <Trash2 className="w-4 h-4 text-destructive" />
                </Button>
              </div>
            ),
          },
        ]}
      />

      <FormDialog open={open} onOpenChange={setOpen} title={editing ? "Editar acomodação" : "Nova acomodação"}
        saving={save.isPending} onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
        <div><Label htmlFor="ac-name">Nome *</Label><Input id="ac-name" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Ex.: Chalé da Mata" /></div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <Label>Tipo</Label>
            <Select value={form.room_type} onValueChange={(v) => setForm({ ...form, room_type: v })}>
              <SelectTrigger aria-label="Tipo"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="chale">Chalé</SelectItem>
                <SelectItem value="loft">Loft</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div><Label htmlFor="ac-cap">Capacidade (hóspedes)</Label><Input id="ac-cap" type="number" min={1} value={form.capacity} onChange={(e) => setForm({ ...form, capacity: parseInt(e.target.value) || 1 })} /></div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div><Label htmlFor="ac-price">Diária normal (R$) *</Label><Input id="ac-price" type="number" step="0.01" min={0} required value={form.price} onChange={(e) => setForm({ ...form, price: parseFloat(e.target.value) || 0 })} /></div>
          <div>
            <Label htmlFor="ac-wprice">Diária fim de semana (R$)</Label>
            <Input id="ac-wprice" type="number" step="0.01" min={0} value={form.weekend_price} onChange={(e) => setForm({ ...form, weekend_price: e.target.value })} placeholder="Igual à normal" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground -mt-1">A diária de fim de semana vale para as noites de sexta, sábado e domingo.</p>
        <div><Label htmlFor="ac-desc">Descrição</Label><Textarea id="ac-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
        <div><Label htmlFor="ac-amen">Comodidades (separadas por vírgula)</Label><Input id="ac-amen" value={form.amenities} onChange={(e) => setForm({ ...form, amenities: e.target.value })} placeholder="Wi-Fi, Lareira, Hidromassagem" /></div>
        <div><Label htmlFor="ac-rules">Regras da casa</Label><Textarea id="ac-rules" rows={2} value={form.rules} onChange={(e) => setForm({ ...form, rules: e.target.value })} placeholder="Check-in 14h, check-out 12h…" /></div>
        <div>
          <Label>Fotos</Label>
          <div className="flex flex-wrap gap-2 mt-1">
            {form.photos.map((url) => (
              <div key={url} className="relative w-20 h-20">
                <img src={url} alt="" className="w-20 h-20 rounded-md object-cover border" />
                <button type="button" aria-label="Remover foto"
                  className="absolute -top-1.5 -right-1.5 bg-background border rounded-full p-0.5"
                  onClick={() => setForm({ ...form, photos: form.photos.filter((p) => p !== url) })}>
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
            <label className="w-20 h-20 rounded-md border border-dashed flex flex-col items-center justify-center text-xs text-muted-foreground cursor-pointer hover:bg-muted/50">
              <ImagePlus className="w-4 h-4 mb-1" />
              {uploading ? "Enviando…" : "Adicionar"}
              <input type="file" accept="image/*" multiple className="sr-only" disabled={uploading}
                onChange={(e) => { uploadPhotos(e.target.files); e.target.value = ""; }} />
            </label>
          </div>
        </div>
        <div className="rounded-md border bg-muted/30 p-3 space-y-3">
          <p className="text-xs font-medium flex items-center gap-1.5"><Lock className="w-3.5 h-3.5" /> Dados privados — nunca aparecem no site</p>
          <div><Label htmlFor="ac-ical">Link iCal de importação (Airbnb/Booking)</Label><Input id="ac-ical" type="url" value={form.ical_url} onChange={(e) => setForm({ ...form, ical_url: e.target.value })} placeholder="https://…/calendar.ics" /></div>
          <div><Label htmlFor="ac-lock">Senha da fechadura</Label><Input id="ac-lock" value={form.lock_code} onChange={(e) => setForm({ ...form, lock_code: e.target.value })} autoComplete="off" /></div>
        </div>
        <div className="flex items-center justify-between">
          <Label htmlFor="ac-active">Ativa (aparece para reserva)</Label>
          <Switch id="ac-active" checked={form.active} onCheckedChange={(v) => setForm({ ...form, active: v })} />
        </div>
      </FormDialog>
    </div>
  );
}
