import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { TreePine, BadgePercent, MessageCircle, CalendarCheck, MapPin, Star, Users, ArrowRight } from "lucide-react";
import heroAsset from "@/assets/hero.jpg.asset.json";
import chaleAsset from "@/assets/chale.jpg.asset.json";
import loftAsset from "@/assets/loft.jpg.asset.json";
import { SITE_NAME, SITE_SLUG, whatsappLink } from "@/lib/site";
import { LANDING_DEFAULTS } from "@/lib/landing";
import { getLandingData } from "@/lib/landing.functions";

const landingQuery = queryOptions({ queryKey: ["landing"], queryFn: () => getLandingData() });

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(landingQuery),
  head: ({ loaderData }) => {
    const seo = loaderData?.landing.seo ?? LANDING_DEFAULTS.seo;
    const cover = loaderData?.landing.hero.image_url;
    return {
      meta: [
        { title: seo.title },
        { name: "description", content: seo.description },
        { property: "og:title", content: seo.title },
        { property: "og:description", content: seo.description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        ...(cover?.startsWith("https://")
          ? [{ property: "og:image", content: cover }, { name: "twitter:image", content: cover }]
          : []),
      ],
      links: [{ rel: "preload", as: "image", href: cover || heroAsset.url, fetchPriority: "high" }],
    };
  },
  component: Landing,
  errorComponent: LandingError,
  notFoundComponent: () => <div className="min-h-screen flex items-center justify-center">Página não encontrada.</div>,
});

function LandingError({ reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 text-center px-4">
      <p className="text-muted-foreground">Não foi possível carregar a página.</p>
      <Button onClick={() => { router.invalidate(); reset(); }}>Tentar novamente</Button>
    </div>
  );
}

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

const BENEFIT_ICONS = [BadgePercent, CalendarCheck, MessageCircle];
const reserveLink = { to: "/reservar/$slug", params: { slug: SITE_SLUG } } as const;

function Landing() {
  const { data } = useSuspenseQuery(landingQuery);
  const { hero, benefits, testimonials, location } = data.landing;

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
        <img src={hero.image_url || heroAsset.url} alt="Cabanas Jireh em meio à natureza de Piraí-RJ" fetchPriority="high"
          width={1672} height={941} className="absolute inset-0 w-full h-full object-cover" />
        <div className="absolute inset-0 bg-linear-to-t from-black/75 via-black/30 to-black/40" />
        <div className="relative max-w-6xl mx-auto px-4 pb-16 pt-32 text-white w-full">
          <p className="inline-flex items-center gap-1.5 text-sm bg-white/15 backdrop-blur-sm rounded-full px-3 py-1 mb-4">
            <MapPin className="w-3.5 h-3.5" /> {hero.badge}
          </p>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight max-w-3xl">{hero.headline}</h1>
          <p className="mt-4 text-lg text-white/85 max-w-xl">{hero.subtitle}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link {...reserveLink}><Button size="lg">{hero.cta_label} <ArrowRight className="w-4 h-4 ml-1" /></Button></Link>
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
          <h2 className="text-3xl font-bold tracking-tight">{benefits.title}</h2>
          <div className="grid sm:grid-cols-3 gap-6 mt-8">
            {benefits.cards.map((b, i) => {
              const Icon = BENEFIT_ICONS[i] ?? BadgePercent;
              return (
                <div key={i}>
                  <span className="w-11 h-11 rounded-xl bg-primary text-primary-foreground flex items-center justify-center"><Icon className="w-5 h-5" /></span>
                  <h3 className="font-semibold mt-4">{b.title}</h3>
                  <p className="text-sm text-muted-foreground mt-1">{b.text}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {testimonials.length > 0 && (
        <section className="max-w-6xl mx-auto px-4 py-20">
          <h2 className="text-3xl font-bold tracking-tight">Quem já se hospedou</h2>
          <div className="grid md:grid-cols-3 gap-6 mt-8">
            {testimonials.map((t, i) => (
              <Card key={i}>
                <CardContent className="p-6">
                  <div className="flex gap-0.5 text-amber-500" role="img" aria-label={`${t.rating} de 5 estrelas`}>
                    {Array.from({ length: 5 }, (_, s) => <Star key={s} className={`w-4 h-4 ${s < t.rating ? "fill-current" : "opacity-30"}`} />)}
                  </div>
                  <p className="mt-3 text-sm">“{t.text}”</p>
                  <p className="mt-4 text-sm font-medium flex items-center gap-1.5"><Users className="w-4 h-4 text-muted-foreground" /> {t.name}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </section>
      )}

      <section id="localizacao" className="border-t">
        <div className="max-w-6xl mx-auto px-4 py-20 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <h2 className="text-3xl font-bold tracking-tight">Localização e contato</h2>
            <p className="text-muted-foreground mt-3">{location.text}</p>
            {location.address && <p className="mt-3 text-sm flex items-start gap-2"><MapPin className="w-4 h-4 mt-0.5 text-primary shrink-0" /> {location.address}</p>}
            <div className="flex flex-wrap gap-3 mt-6">
              <a href={location.maps_url} target="_blank" rel="noopener noreferrer">
                <Button variant="outline"><MapPin className="w-4 h-4 mr-2" /> Abrir no mapa</Button>
              </a>
              {data.whatsapp && (
                <a href={whatsappLink(data.whatsapp, `Olá! Vim pelo site da ${SITE_NAME} e gostaria de mais informações.`)} target="_blank" rel="noopener noreferrer">
                  <Button variant="outline"><MessageCircle className="w-4 h-4 mr-2" /> Falar no WhatsApp</Button>
                </a>
              )}
            </div>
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
