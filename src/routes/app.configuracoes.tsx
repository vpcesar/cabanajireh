import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { useAuth } from "@/hooks/use-auth";
import { PageHeader } from "@/components/page-header";
import { BookingLinkCard } from "@/components/booking-link-card";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export const Route = createFileRoute("/app/configuracoes")({ component: ConfigPage });

function ConfigPage() {
  const { data: company } = useCurrentCompany();
  const { user } = useAuth();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    nome_fantasia: "", email_contato: "", telefone_comercial: "", whatsapp: "", pix_key: "", pix_holder: "",
  });

  useEffect(() => {
    if (company) setForm({
      nome_fantasia: company.nome_fantasia ?? company.name ?? "",
      email_contato: company.email_contato ?? "",
      telefone_comercial: company.telefone_comercial ?? "",
      whatsapp: company.whatsapp ?? "",
      pix_key: company.pix_key ?? "",
      pix_holder: company.pix_holder ?? "",
    });
  }, [company]);

  const save = useMutation({
    mutationFn: async () => {
      if (!company?.id) throw new Error("Empresa não encontrada");
      const { error } = await supabase.from("company").update({
        nome_fantasia: form.nome_fantasia,
        email_contato: form.email_contato || null,
        telefone_comercial: form.telefone_comercial || null,
        whatsapp: form.whatsapp || null,
        pix_key: form.pix_key || null,
        pix_holder: form.pix_holder || null,
      }).eq("id", company.id);
      if (error) throw error;
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["current-company"] }); toast.success("Configurações salvas"); },
    onError: (e: any) => toast.error(e.message),
  });

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div>
      <PageHeader title="Configurações" description="Contatos, pagamento e link público de reservas" />
      <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }} className="grid gap-6 lg:grid-cols-2 items-start">
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Contato</CardTitle>
              <CardDescription>Aparece para os hóspedes na página de reservas.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div><Label htmlFor="cfg-nome">Nome</Label><Input id="cfg-nome" value={form.nome_fantasia} onChange={set("nome_fantasia")} /></div>
              <div><Label htmlFor="cfg-whats">WhatsApp (recebe os comprovantes)</Label><Input id="cfg-whats" value={form.whatsapp} onChange={set("whatsapp")} placeholder="(24) 99999-9999" /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="cfg-email">E-mail</Label><Input id="cfg-email" type="email" value={form.email_contato} onChange={set("email_contato")} /></div>
                <div><Label htmlFor="cfg-tel">Telefone</Label><Input id="cfg-tel" value={form.telefone_comercial} onChange={set("telefone_comercial")} /></div>
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Pagamento por PIX</CardTitle>
              <CardDescription>Mostrado ao hóspede logo depois que ele faz a reserva.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div><Label htmlFor="cfg-pix">Chave PIX (Copia e Cola)</Label><Input id="cfg-pix" value={form.pix_key} onChange={set("pix_key")} /></div>
              <div><Label htmlFor="cfg-holder">Nome do titular</Label><Input id="cfg-holder" value={form.pix_holder} onChange={set("pix_holder")} /></div>
            </CardContent>
          </Card>
          <div className="flex items-center gap-3">
            <Button type="submit" disabled={save.isPending}>{save.isPending ? "Salvando…" : "Salvar configurações"}</Button>
            <p className="text-xs text-muted-foreground">Conta: {user?.email}</p>
          </div>
        </div>
        <BookingLinkCard />
      </form>
    </div>
  );
}
