import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useCurrentCompany } from "@/hooks/use-current-company";
import { PageHeader } from "@/components/page-header";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ExternalLink, ImagePlus, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { resolveLanding, type LandingContent } from "@/lib/landing";
import chaleAsset from "@/assets/chale.jpg.asset.json";
import loftAsset from "@/assets/loft.jpg.asset.json";
import heroAsset from "@/assets/hero.jpg.asset.json";

export const Route = createFileRoute("/app/site")({
  head: () => ({ meta: [{ title: "Landing Page — Cabanas Jireh" }, { name: "robots", content: "noindex" }] }),
  component: SitePage,
});

const BUCKET = "accommodation-photos";
const TEN_YEARS = 60 * 60 * 24 * 365 * 10;

function SitePage() {
  const { data: company, isLoading } = useCurrentCompany();
  const qc = useQueryClient();
  const [content, setContent] = useState<LandingContent | null>(null);
  const [contact, setContact] = useState({ whatsapp: "", pix_key: "" });
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (!company) return;
    setContent(resolveLanding(company.landing));
    setContact({ whatsapp: company.whatsapp ?? "", pix_key: company.pix_key ?? "" });
  }, [company]);

  const save = useMutation({
    mutationFn: async () => {
      if (!company?.id || !content) throw new Error("Empresa não encontrada");
      const { error } = await supabase.from("company").update({
        landing: content as unknown as NonNullable<Json>,
        whatsapp: contact.whatsapp || null,
        pix_key: contact.pix_key || null,
      }).eq("id", company.id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["current-company"] });
      qc.invalidateQueries({ queryKey: ["landing"] });
      toast.success("Landing page atualizada");
    },
    onError: (e: any) => toast.error("Não foi possível salvar: " + e.message),
  });

  const uploadCover = async (file: File | undefined, stayIndex?: number) => {
    if (!file || !company?.id || !content) return;
    setUploading(true);
    try {
      const path = `${company.id}/site/${crypto.randomUUID()}.${file.name.split(".").pop() ?? "jpg"}`;
      const { error } = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type });
      if (error) throw error;
      const { data, error: signErr } = await supabase.storage.from(BUCKET).createSignedUrl(path, TEN_YEARS);
      if (signErr) throw signErr;
      setContent((current) => !current ? current : stayIndex === undefined
        ? { ...current, hero: { ...current.hero, image_url: data.signedUrl } }
        : { ...current, stays: { ...current.stays, cards: current.stays.cards.map((card, i) => i === stayIndex ? { ...card, image_url: data.signedUrl } : card) } });
      toast.success("Imagem enviada. Salve para publicar.");
    } catch (e: any) {
      toast.error("Não foi possível enviar a imagem: " + e.message);
    } finally {
      setUploading(false);
    }
  };

  if (isLoading || !content) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label="Carregando editor">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-64 w-full" />
        <Skeleton className="h-48 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  const c = content;
  const setHero = (k: keyof LandingContent["hero"], v: string) => setContent({ ...c, hero: { ...c.hero, [k]: v } });
  const setLocation = (k: keyof LandingContent["location"], v: string) => setContent({ ...c, location: { ...c.location, [k]: v } });
  const setSeo = (k: keyof LandingContent["seo"], v: string) => setContent({ ...c, seo: { ...c.seo, [k]: v } });
  const setCard = (i: number, k: "title" | "text", v: string) =>
    setContent({ ...c, benefits: { ...c.benefits, cards: c.benefits.cards.map((card, idx) => (idx === i ? { ...card, [k]: v } : card)) } });
  const setStay = (i: number, patch: Partial<LandingContent["stays"]["cards"][number]>) =>
    setContent({ ...c, stays: { ...c.stays, cards: c.stays.cards.map((card, idx) => idx === i ? { ...card, ...patch } : card) } });
  const setTestimonial = (i: number, patch: Partial<LandingContent["testimonials"][number]>) =>
    setContent({ ...c, testimonials: c.testimonials.map((t, idx) => (idx === i ? { ...t, ...patch } : t)) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); save.mutate(); }}>
      <PageHeader
        title="Landing Page"
        description="Edite os textos e imagens da página inicial. Campos vazios voltam para o texto padrão."
        action={
          <div className="flex gap-2">
            <Button type="button" variant="outline" asChild>
              <a href="/" target="_blank" rel="noopener noreferrer"><ExternalLink className="w-4 h-4 mr-1" /> Ver LP ao vivo</a>
            </Button>
            <Button type="submit" disabled={save.isPending || uploading}>{save.isPending ? "Salvando…" : "Salvar alterações"}</Button>
          </div>
        }
      />

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <Card>
          <CardHeader><CardTitle className="text-base">Hero (topo da página)</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label htmlFor="lp-badge">Badge superior</Label><Input id="lp-badge" value={c.hero.badge} onChange={(e) => setHero("badge", e.target.value)} /></div>
            <div><Label htmlFor="lp-h1">Headline principal (H1)</Label><Textarea id="lp-h1" rows={2} value={c.hero.headline} onChange={(e) => setHero("headline", e.target.value)} /></div>
            <div><Label htmlFor="lp-sub">Subtítulo</Label><Textarea id="lp-sub" rows={2} value={c.hero.subtitle} onChange={(e) => setHero("subtitle", e.target.value)} /></div>
            <div><Label htmlFor="lp-cta">Texto do botão</Label><Input id="lp-cta" value={c.hero.cta_label} onChange={(e) => setHero("cta_label", e.target.value)} /></div>
            <div>
              <Label htmlFor="lp-img">Imagem de capa (URL ou envio)</Label>
              <div className="flex gap-2">
                <Input id="lp-img" type="url" placeholder="Vazio = imagem padrão" value={c.hero.image_url} onChange={(e) => setHero("image_url", e.target.value)} />
                <Button type="button" variant="outline" disabled={uploading} asChild>
                  <label className="cursor-pointer">
                    <ImagePlus className="w-4 h-4 mr-1" /> {uploading ? "Enviando…" : "Enviar"}
                    <input type="file" accept="image/*" className="sr-only" disabled={uploading}
                      onChange={(e) => { uploadCover(e.target.files?.[0]); e.target.value = ""; }} />
                  </label>
                </Button>
              </div>
              <div className="relative mt-3 rounded-lg overflow-hidden aspect-video bg-muted">
                <img src={c.hero.image_url || heroAsset.url} alt="Prévia da capa" className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-linear-to-t from-black/75 to-black/20" />
                <div className="absolute inset-x-0 bottom-0 p-4 text-white">
                  <p className="text-[10px] bg-white/20 rounded-full px-2 py-0.5 inline-block">{c.hero.badge}</p>
                  <p className="font-bold leading-tight mt-1">{c.hero.headline}</p>
                  <p className="text-xs text-white/85 mt-1">{c.hero.subtitle}</p>
                  <span className="inline-block mt-2 text-xs bg-primary rounded-md px-2.5 py-1">{c.hero.cta_label}</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Chalés e lofts</CardTitle>
            <CardDescription>Edite a apresentação das acomodações na página inicial. Isso não altera o cadastro nem os valores das reservas.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div><Label htmlFor="lp-stays-title">Título da seção</Label><Input id="lp-stays-title" value={c.stays.title} onChange={(e) => setContent({ ...c, stays: { ...c.stays, title: e.target.value } })} /></div>
            <div><Label htmlFor="lp-stays-subtitle">Subtítulo da seção</Label><Textarea id="lp-stays-subtitle" value={c.stays.subtitle} onChange={(e) => setContent({ ...c, stays: { ...c.stays, subtitle: e.target.value } })} /></div>
            <div className="grid gap-4 md:grid-cols-2">
              {c.stays.cards.map((card, i) => (
                <div key={i} className="rounded-lg border p-4 space-y-3 min-w-0">
                  <h3 className="font-semibold">{i === 0 ? "Chalés" : "Lofts"}</h3>
                  <div><Label htmlFor={`lp-stay-title-${i}`}>Título da acomodação {i + 1}</Label><Input id={`lp-stay-title-${i}`} value={card.title} onChange={(e) => setStay(i, { title: e.target.value })} /></div>
                  <div><Label htmlFor={`lp-stay-text-${i}`}>Descrição da acomodação {i + 1}</Label><Textarea id={`lp-stay-text-${i}`} rows={3} value={card.text} onChange={(e) => setStay(i, { text: e.target.value })} /></div>
                  <div><Label htmlFor={`lp-stay-img-${i}`}>Imagem da acomodação {i + 1} (URL)</Label><Input id={`lp-stay-img-${i}`} type="url" placeholder="Vazio = imagem padrão" value={card.image_url} onChange={(e) => setStay(i, { image_url: e.target.value })} /></div>
                  <div><Label htmlFor={`lp-stay-upload-${i}`}>Enviar foto da acomodação {i + 1}</Label><Input id={`lp-stay-upload-${i}`} type="file" accept="image/*" disabled={uploading} onChange={(e) => { uploadCover(e.target.files?.[0], i); e.target.value = ""; }} /></div>
                  <img src={card.image_url || (i === 0 ? chaleAsset.url : loftAsset.url)} alt={`Prévia da acomodação ${i + 1}`} loading="lazy" width={1448} height={1086} className="w-full aspect-[4/3] object-cover rounded-md" />
                  {card.tags.map((tag, j) => (
                    <div key={j}><Label htmlFor={`lp-stay-tag-${i}-${j}`}>Etiqueta {j + 1} da acomodação {i + 1}</Label><Input id={`lp-stay-tag-${i}-${j}`} value={tag} onChange={(e) => setStay(i, { tags: card.tags.map((t, idx) => idx === j ? e.target.value : t) })} /></div>
                  ))}
                  <div><Label htmlFor={`lp-stay-cta-${i}`}>Texto do botão da acomodação {i + 1}</Label><Input id={`lp-stay-cta-${i}`} value={card.cta_label} onChange={(e) => setStay(i, { cta_label: e.target.value })} /></div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">Benefícios da reserva direta</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div><Label htmlFor="lp-btitle">Título do bloco</Label><Input id="lp-btitle" value={c.benefits.title} onChange={(e) => setContent({ ...c, benefits: { ...c.benefits, title: e.target.value } })} /></div>
            {c.benefits.cards.map((card, i) => (
              <div key={i} className="rounded-md border p-3 space-y-2">
                <Label htmlFor={`lp-card-t-${i}`}>Card {i + 1}</Label>
                <Input id={`lp-card-t-${i}`} aria-label={`Título do card ${i + 1}`} value={card.title} onChange={(e) => setCard(i, "title", e.target.value)} />
                <Textarea rows={2} aria-label={`Texto do card ${i + 1}`} value={card.text} onChange={(e) => setCard(i, "text", e.target.value)} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle className="text-base">Depoimentos</CardTitle>
              <CardDescription>Sem depoimentos, o bloco não aparece na página.</CardDescription>
            </div>
            <Button type="button" variant="outline" size="sm"
              onClick={() => setContent({ ...c, testimonials: [...c.testimonials, { name: "", rating: 5, text: "" }] })}>
              <Plus className="w-4 h-4 mr-1" /> Adicionar
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {c.testimonials.length === 0 && <p className="text-sm text-muted-foreground">Nenhum depoimento.</p>}
            {c.testimonials.map((t, i) => (
              <div key={i} className="rounded-md border p-3 space-y-2">
                <div className="grid grid-cols-[minmax(0,1fr)_auto_auto] gap-2 items-center">
                  <Input aria-label={`Nome do hóspede ${i + 1}`} placeholder="Nome do hóspede" value={t.name} onChange={(e) => setTestimonial(i, { name: e.target.value })} />
                  <Select value={String(t.rating)} onValueChange={(v) => setTestimonial(i, { rating: Number(v) })}>
                    <SelectTrigger aria-label={`Nota do depoimento ${i + 1}`} className="w-24"><SelectValue /></SelectTrigger>
                    <SelectContent>{[5, 4, 3, 2, 1].map((n) => <SelectItem key={n} value={String(n)}>{n} ★</SelectItem>)}</SelectContent>
                  </Select>
                  <Button type="button" size="icon" variant="ghost" aria-label={`Remover depoimento ${i + 1}`}
                    onClick={() => setContent({ ...c, testimonials: c.testimonials.filter((_, idx) => idx !== i) })}>
                    <Trash2 className="w-4 h-4 text-destructive" />
                  </Button>
                </div>
                <Textarea rows={2} aria-label={`Relato ${i + 1}`} placeholder="Relato" value={t.text} onChange={(e) => setTestimonial(i, { text: e.target.value })} />
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle className="text-base">Localização e contato</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><Label htmlFor="lp-loc">Texto sobre Piraí-RJ</Label><Textarea id="lp-loc" rows={3} value={c.location.text} onChange={(e) => setLocation("text", e.target.value)} /></div>
              <div><Label htmlFor="lp-addr">Endereço / referência</Label><Input id="lp-addr" value={c.location.address} onChange={(e) => setLocation("address", e.target.value)} /></div>
              <div><Label htmlFor="lp-maps">Link do Google Maps</Label><Input id="lp-maps" type="url" value={c.location.maps_url} onChange={(e) => setLocation("maps_url", e.target.value)} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label htmlFor="lp-whats">WhatsApp oficial</Label><Input id="lp-whats" value={contact.whatsapp} onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })} /></div>
                <div><Label htmlFor="lp-pix">Chave PIX</Label><Input id="lp-pix" value={contact.pix_key} onChange={(e) => setContact({ ...contact, pix_key: e.target.value })} /></div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">SEO básico</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label htmlFor="lp-seo-t">Título da aba</Label>
                <Input id="lp-seo-t" value={c.seo.title} maxLength={70} onChange={(e) => setSeo("title", e.target.value)} />
                <p className="text-xs text-muted-foreground mt-1">{c.seo.title.length}/70</p>
              </div>
              <div>
                <Label htmlFor="lp-seo-d">Meta description</Label>
                <Textarea id="lp-seo-d" rows={3} value={c.seo.description} maxLength={170} onChange={(e) => setSeo("description", e.target.value)} />
                <p className="text-xs text-muted-foreground mt-1">{c.seo.description.length}/170</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  );
}
