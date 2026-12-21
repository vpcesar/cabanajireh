import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { TreePine } from "lucide-react";
import { toast } from "sonner";
import { SITE_NAME, SITE_SLUG } from "@/lib/site";

export const Route = createFileRoute("/app/onboarding")({ component: Onboarding });

function Onboarding() {
  const { user, signOut } = useAuth();
  const { data: company } = useCurrentCompany();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [blocked, setBlocked] = useState(false);
  const [form, setForm] = useState({ whatsapp: "", email_contato: "", pix_key: "", pix_holder: "" });

  useEffect(() => {
    if (company?.onboarding_concluido) navigate({ to: "/app/dashboard" });
  }, [company, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);
    try {
      const payload = {
        name: SITE_NAME,
        nome_fantasia: SITE_NAME,
        slug: SITE_SLUG,
        whatsapp: form.whatsapp || null,
        email_contato: form.email_contato || user.email || null,
        pix_key: form.pix_key || null,
        pix_holder: form.pix_holder || null,
        primary_color: "#0891b2",
        status_cobranca: "ativo" as const,
        onboarding_concluido: true,
        onboarding_step: 5,
      };
      if (company?.id) {
        const { error } = await supabase.from("company").update(payload).eq("id", company.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase
          .from("company").insert({ ...payload, created_by: user.id }).select("id").single();
        if (error) {
          if (error.code === "23505") { setBlocked(true); return; }
          throw error;
        }
        await supabase.from("company_user").insert({
          company_id: data.id, user_id: user.id, email: user.email ?? "",
          nome: user.email ?? "", role: "owner", convite_aceito: true,
        });
      }
      await qc.invalidateQueries({ queryKey: ["current-company"] });
      toast.success("Tudo pronto! Cadastre agora suas acomodações.");
      navigate({ to: "/app/acomodacoes" });
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--surface)] py-10 px-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <TreePine className="w-4 h-4 text-white" />
            </div>
            <span className="font-semibold">{SITE_NAME}</span>
          </div>
          <CardTitle>{blocked ? "Acesso restrito" : "Configuração inicial"}</CardTitle>
          <CardDescription>
            {blocked
              ? `Este sistema é exclusivo da ${SITE_NAME} e já tem um responsável. Peça acesso ao administrador.`
              : "Informe os contatos e a chave PIX usados nas reservas. Você pode alterar depois em Configurações."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {blocked ? (
            <Button variant="outline" onClick={() => signOut().then(() => navigate({ to: "/" }))}>Sair</Button>
          ) : (
            <form onSubmit={submit} className="space-y-3">
              <div>
                <Label htmlFor="ob-whats">WhatsApp de atendimento *</Label>
                <Input id="ob-whats" required placeholder="(24) 99999-9999" value={form.whatsapp}
                  onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="ob-email">E-mail de contato</Label>
                <Input id="ob-email" type="email" value={form.email_contato}
                  onChange={(e) => setForm({ ...form, email_contato: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="ob-pix">Chave PIX (Copia e Cola)</Label>
                <Input id="ob-pix" value={form.pix_key} onChange={(e) => setForm({ ...form, pix_key: e.target.value })} />
              </div>
              <div>
                <Label htmlFor="ob-holder">Nome do titular do PIX</Label>
                <Input id="ob-holder" value={form.pix_holder} onChange={(e) => setForm({ ...form, pix_holder: e.target.value })} />
              </div>
              <Button type="submit" disabled={saving} className="w-full">
                {saving ? "Salvando…" : "Concluir e abrir o painel"}
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
