import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  TreePine, BadgePercent, MessageCircle, ShieldCheck, CalendarCheck, MapPin, Star, Users, ArrowRight,
} from "lucide-react";
import heroAsset from "@/assets/hero.jpg.asset.json";
import chaleAsset from "@/assets/chale.jpg.asset.json";
import loftAsset from "@/assets/loft.jpg.asset.json";
import { SITE_NAME, SITE_SLUG } from "@/lib/site";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Cabanas Jireh — Chalés e lofts em Piraí-RJ | Reserva direta" },
      { name: "description", content: "Chalés e lofts em meio à natureza de Piraí-RJ. Reserve direto com a Cabanas Jireh, sem taxas de Booking ou Airbnb, e pague por PIX." },
      { property: "og:title", content: "Cabanas Jireh — Chalés e lofts em Piraí-RJ" },
      { property: "og:description", content: "Reserva direta, sem taxas de intermediários. Escolha as datas e veja o valor na hora." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "preload", as: "image", href: heroAsset.url, fetchPriority: "high" }],
  }),
  component: Landing,
});

const STAYS = [
  {
    title: "Chalés",
    image: chaleAsset.url,
    text: "Madeira, aconchego e vista para o verde. Ideais para casais e famílias que querem desacelerar.",
    tags: ["Clima de montanha", "Privacidade", "Natureza na porta"],
  },
  {
    title: "Lofts",
    image: loftAsset.url,
    text: "Ambientes amplos e modernos, com tudo integrado para uma estadia prática e confortável.",
    tags: ["Espaço integrado", "Conforto moderno", "Varanda com vista"],
  },
];

const BENEFITS = [
  { icon: BadgePercent, title: "Sem taxas de intermediários", text: "Reservando direto você não paga as taxas de serviço cobradas por Booking e Airbnb." },
  { icon: CalendarCheck, title: "Valor total na hora", text: "Escolha as datas e veja o total calculado automaticamente, com diária normal e de fim de semana." },
  { icon: MessageCircle, title: "Atendimento direto", text: "Você fala com quem cuida das cabanas, pelo WhatsApp, antes e durante a estadia." },
  { icon: ShieldCheck, title: "Pagamento simples por PIX", text: "Copie a chave, pague e envie o comprovante pelo WhatsApp. Pronto." },
];

// Depoimentos ilustrativos — substituir por avaliações reais de hóspedes.
const TESTIMONIALS = [
  { name: "Mariana e Felipe", text: "Lugar tranquilo, tudo muito limpo e um silêncio que a gente não encontra mais. Voltaremos com certeza." },
  { name: "Carla S.", text: "Reservei direto pelo site, paguei no PIX e em minutos estava tudo confirmado. Muito prático." },
  { name: "Rodrigo A.", text: "O chalé é ainda mais bonito ao vivo. Atendimento atencioso do início ao fim." },
];

const reserveLink = { to: "/reservar/$slug", params: { slug: SITE_SLUG } } as const;

function Landing() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="absolute inset-x-0 top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between text-white">
          <div className="flex items-center gap-2 font-semibold tracking-tight">
            <span className="w-9 h-9 rounded-lg bg-primary flex items-center justify-center"><TreePine className="w-5 h-5" /></span>
            {SITE_NAME}
          </div>
          <nav className="flex items-center gap-4 text-sm">
            <a href="#acomodacoes" className="hidden sm:inline hover:underline">Acomodações</a>
            <a href="#localizacao" className="hidden sm:inline hover:underline">Localização</a>
            <Link {...reserveLink}><Button size="sm">Reservar</Button></Link>
          </nav>
        </div>
      </header>

      <section className="relative min-h-[620px] flex items-end">
        <img src={heroAsset.url} alt="Chalé de madeira da Cabanas Jireh cercado pela mata em Piraí-RJ" fetchPriority="high"
          width={1672} height={941} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/40" />
        <div className="relative max-w-6xl mx-auto px-4 pb-16 pt-32 text-white">
          <p className="inline-flex items-center gap-1.5 text-sm bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 mb-4">
            <MapPin className="w-3.5 h-3.5" /> Piraí · Rio de Janeiro
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight max-w-3xl">Seu refúgio na natureza, reservado direto com a gente.</h1>
          <p className="mt-4 text-lg text-white/85 max-w-xl">Chalés e lofts para descansar de verdade. Sem taxas de Booking ou Airbnb.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link {...reserveLink}><Button size="lg">Ver datas e valores <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
            <a href="#acomodacoes"><Button size="lg" variant="outline" className="bg-white/10 text-white border-white/40 hover:bg-white/20 hover:text-white">Conhecer as acomodações</Button></a>
          </div>
        </div>
      </section>

      <section id="acomodacoes" className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Chalés e lofts</h2>
        <p className="text-muted-foreground mt-2 max-w-2xl">Dois jeitos de se hospedar, o mesmo cuidado em cada detalhe.</p>
        <div className="grid md:grid-cols-2 gap-6 mt-8">
          {STAYS.map((s) => (
            <Card key={s.title} className="overflow-hidden py-0">
              <img src={s.image} alt={`${s.title} da Cabanas Jireh`} loading="lazy" width={1448} height={1086} className="w-full aspect-[4/3] object-cover" />
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold">{s.title}</h3>
                <p className="text-muted-foreground mt-2">{s.text}</p>
                <ul className="flex flex-wrap gap-2 mt-4">
                  {s.tags.map((t) => <li key={t} className="text-xs bg-primary/10 text-primary rounded-full px-2.5 py-1">{t}</li>)}
                </ul>
                <Link {...reserveLink} className="inline-flex items-center gap-1 text-primary font-medium mt-5 hover:underline">
                  Ver disponibilidade <ArrowRight className="w-4 h-4" />
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="bg-[var(--brand-light)]">
        <div className="max-w-6xl mx-auto px-4 py-20">
          <h2 className="text-3xl font-bold tracking-tight">Por que reservar direto?</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6 mt-8">
            {BENEFITS.map((b) => (
              <div key={b.title}>
                <span className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center"><b.icon className="w-5 h-5" /></span>
                <h3 className="font-semibold mt-4">{b.title}</h3>
                <p className="text-sm text-muted-foreground mt-1">{b.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-20">
        <h2 className="text-3xl font-bold tracking-tight">Quem já se hospedou</h2>
        <div className="grid md:grid-cols-3 gap-6 mt-8">
          {TESTIMONIALS.map((t) => (
            <Card key={t.name}>
              <CardContent className="p-6">
                <div className="flex gap-0.5 text-amber-500" aria-label="5 estrelas">
                  {Array.from({ length: 5 }, (_, i) => <Star key={i} className="w-4 h-4 fill-current" />)}
                </div>
                <p className="mt-3 text-sm">“{t.text}”</p>
                <p className="mt-4 text-sm font-medium flex items-center gap-1.5"><Users className="w-4 h-4 text-muted-foreground" /> {t.name}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section id="localizacao" className="border-t">
        <div className="max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Localização</h2>
            <p className="text-muted-foreground mt-3">
              Estamos em Piraí, no sul do estado do Rio de Janeiro, com acesso pela Rodovia Presidente Dutra — perto o bastante para um fim de semana, longe o bastante para esquecer a rotina.
            </p>
            <a href="https://www.google.com/maps/search/?api=1&query=Cabanas+Jireh+Pira%C3%AD+RJ" target="_blank" rel="noopener noreferrer">
              <Button variant="outline" className="mt-6"><MapPin className="w-4 h-4 mr-2" /> Abrir no mapa</Button>
            </a>
          </div>
          <div className="rounded-2xl bg-primary text-primary-foreground p-8">
            <h3 className="text-2xl font-bold">Pronto para descansar?</h3>
            <p className="mt-2 text-primary-foreground/85">Escolha as datas, veja o valor total e garanta sua cabana em poucos minutos.</p>
            <Link {...reserveLink}><Button size="lg" variant="secondary" className="mt-6">Reservar agora</Button></Link>
          </div>
        </div>
      </section>

      <footer className="border-t">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-wrap items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>© {new Date().getFullYear()} {SITE_NAME} · Piraí-RJ</span>
          <Link to="/entrar" search={{ tab: "signin" }} className="hover:underline">Área do proprietário</Link>
        </div>
      </footer>
    </div>
  );
}
