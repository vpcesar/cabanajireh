// Conteúdo editável da landing page, guardado em company.landing.
// Campo vazio no banco = usa o texto padrão abaixo.
export interface Testimonial { name: string; rating: number; text: string }
export interface StayCard { title: string; text: string; image_url: string; tags: string[]; cta_label: string }
export interface BenefitCard { title: string; text: string }
export interface LandingContent {
  hero: { badge: string; headline: string; subtitle: string; image_url: string; cta_label: string };
  stays: { title: string; subtitle: string; cards: StayCard[] };
  benefits: { title: string; cards: BenefitCard[] };
  testimonials: Testimonial[];
  location: { text: string; address: string; maps_url: string };
  seo: { title: string; description: string };
}

export const BENEFIT_CARD_COUNT = 3;

export const LANDING_DEFAULTS: LandingContent = {
  hero: {
    badge: "Piraí · Rio de Janeiro",
    headline: "Seu refúgio na natureza, reservado direto com a gente.",
    subtitle: "Chalés e lofts para descansar de verdade. Sem taxas de Booking ou Airbnb.",
    image_url: "", // vazio = imagem de capa padrão do app
    cta_label: "Ver datas e valores",
  },
  stays: {
    title: "Chalés e lofts",
    subtitle: "Dois jeitos de se hospedar, o mesmo cuidado em cada detalhe.",
    cards: [
      { title: "Chalés", text: "Madeira, aconchego e vista para o verde. Ideais para casais e famílias que querem desacelerar.", image_url: "", tags: ["Clima de montanha", "Privacidade", "Natureza na porta"], cta_label: "Ver disponibilidade" },
      { title: "Lofts", text: "Ambientes amplos e modernos, com tudo integrado para uma estadia prática e confortável.", image_url: "", tags: ["Espaço integrado", "Conforto moderno", "Varanda com vista"], cta_label: "Ver disponibilidade" },
    ],
  },
  benefits: {
    title: "Por que reservar direto?",
    cards: [
      { title: "Sem taxas de intermediários", text: "Reservando direto você não paga as taxas de serviço cobradas por Booking e Airbnb." },
      { title: "Valor total na hora", text: "Escolha as datas e veja o total calculado automaticamente, com diária normal e de fim de semana." },
      { title: "Atendimento direto e PIX", text: "Você fala com quem cuida das cabanas pelo WhatsApp e paga por PIX, sem burocracia." },
    ],
  },
  // Depoimentos ilustrativos — o proprietário substitui pelos reais em /app/site.
  testimonials: [
    { name: "Mariana e Felipe", rating: 5, text: "Lugar tranquilo, tudo muito limpo e um silêncio que a gente não encontra mais. Voltaremos com certeza." },
    { name: "Carla S.", rating: 5, text: "Reservei direto pelo site, paguei no PIX e em minutos estava tudo confirmado. Muito prático." },
    { name: "Rodrigo A.", rating: 5, text: "O chalé é ainda mais bonito ao vivo. Atendimento atencioso do início ao fim." },
  ],
  location: {
    text: "Estamos em Piraí, no sul do estado do Rio de Janeiro, com acesso pela Rodovia Presidente Dutra — perto o bastante para um fim de semana, longe o bastante para esquecer a rotina.",
    address: "",
    maps_url: "https://www.google.com/maps/search/?api=1&query=Cabanas+Jireh+Pira%C3%AD+RJ",
  },
  seo: {
    title: "Cabanas Jireh — Chalés e lofts em Piraí-RJ | Reserva direta",
    description: "Chalés e lofts em meio à natureza de Piraí-RJ. Reserve direto com a Cabanas Jireh, sem taxas de Booking ou Airbnb, e pague por PIX.",
  },
};

const obj = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const text = (v: unknown, fallback: string) => (typeof v === "string" && v.trim() ? v.trim() : fallback);

/** Mescla o que está salvo com os textos padrão: todo campo vazio volta para o padrão. */
export function resolveLanding(raw: unknown): LandingContent {
  const d = LANDING_DEFAULTS;
  const r = obj(raw);
  const hero = obj(r["hero"]);
  const stays = obj(r["stays"]);
  const savedStays = Array.isArray(stays["cards"]) ? stays["cards"] : [];
  const benefits = obj(r["benefits"]);
  const location = obj(r["location"]);
  const seo = obj(r["seo"]);
  const savedCards = Array.isArray(benefits["cards"]) ? (benefits["cards"] as unknown[]) : [];

  // Depoimentos: nunca salvos = ilustrativos; lista salva (mesmo vazia) é respeitada.
  const testimonials = Array.isArray(r["testimonials"])
    ? (r["testimonials"] as unknown[]).map(obj)
        .filter((t) => typeof t["name"] === "string" && typeof t["text"] === "string" && (t["text"] as string).trim())
        .map((t) => ({
          name: (t["name"] as string).trim() || "Hóspede",
          text: (t["text"] as string).trim(),
          rating: Math.min(5, Math.max(1, Math.round(Number(t["rating"]) || 5))),
        }))
    : d.testimonials;

  return {
    hero: {
      badge: text(hero["badge"], d.hero.badge),
      headline: text(hero["headline"], d.hero.headline),
      subtitle: text(hero["subtitle"], d.hero.subtitle),
      image_url: text(hero["image_url"], d.hero.image_url),
      cta_label: text(hero["cta_label"], d.hero.cta_label),
    },
    stays: {
      title: text(stays["title"], d.stays.title),
      subtitle: text(stays["subtitle"], d.stays.subtitle),
      cards: d.stays.cards.map((card, i) => {
        const saved = obj(savedStays[i]);
        const tags = Array.isArray(saved["tags"]) ? saved["tags"] : [];
        return {
          title: text(saved["title"], card.title),
          text: text(saved["text"], card.text),
          image_url: text(saved["image_url"], card.image_url),
          cta_label: text(saved["cta_label"], card.cta_label),
          tags: card.tags.map((tag, j) => text(tags[j], tag)),
        };
      }),
    },
    benefits: {
      title: text(benefits["title"], d.benefits.title),
      cards: d.benefits.cards.map((card, i) => {
        const saved = obj(savedCards[i]);
        return { title: text(saved["title"], card.title), text: text(saved["text"], card.text) };
      }),
    },
    testimonials,
    location: {
      text: text(location["text"], d.location.text),
      address: text(location["address"], d.location.address),
      maps_url: text(location["maps_url"], d.location.maps_url),
    },
    seo: {
      title: text(seo["title"], d.seo.title),
      description: text(seo["description"], d.seo.description),
    },
  };
}
