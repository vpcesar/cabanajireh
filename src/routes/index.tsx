import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import {
  BedDouble, Sparkles, Check, ArrowRight, CalendarRange, Coffee, Waves,
  Users, DollarSign, BarChart3, Brain, Globe, Settings, Building2,
  CalendarX, MessageSquareWarning, Percent, LineChart, Notebook, UserX,
  Zap, Star, Clock,
} from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "StayControl AI — Reservas e quartos da sua pousada num só lugar" },
      { name: "description", content: "Reservas online, gestão de quartos, hóspedes, financeiro e IA pra encher sua pousada. 14 dias grátis." },
      { property: "og:title", content: "StayControl AI — Sistema completo para pousadas e hotéis" },
      { property: "og:description", content: "Reservas e quartos da sua pousada num só lugar." },
    ],
  }),
  component: LandingPage,
});

const BRAND = "#0E7490";
const ACCENT = "#F59E0B";

const MODULES = [
  { icon: CalendarRange, title: "Reservas online", desc: "Calendário por quarto com check-in/check-out, ocupação visual e overbooking bloqueado." },
  { icon: BedDouble, title: "Gestão de quartos", desc: "Cadastre quartos por tipo (Standard, Vista Mar, Família) com diária, capacidade e fotos." },
  { icon: Users, title: "Hóspedes recorrentes", desc: "Histórico, preferências e tags VIP. Saiba quem volta e quem sumiu." },
  { icon: Coffee, title: "Café da manhã & extras", desc: "Pacotes opcionais, late check-out, transfer — tudo somando na conta da reserva." },
  { icon: DollarSign, title: "Financeiro integrado", desc: "Entradas e saídas conectadas às reservas. Receita por temporada em tempo real." },
  { icon: BarChart3, title: "Relatórios", desc: "Taxa de ocupação, RevPAR, diária média, ranking de quartos e canais." },
  { icon: Brain, title: "AI Growth", desc: "IA identifica quartos ociosos, hóspedes sumidos e baixa temporada com sugestão de ação." },
  { icon: Globe, title: "Reserva pública", desc: "Link único da pousada. Hóspede escolhe datas e reserva 24/7 sem app." },
  { icon: Settings, title: "Multi-pousada", desc: "Gerencie várias unidades no mesmo painel com regras independentes." },
];

const PAINS = [
  { icon: Notebook, title: "Planilha de reservas", desc: "Cliente pede datas e você precisa cruzar planilha pra ver se tem quarto livre." },
  { icon: UserX, title: "Hóspede que sumiu", desc: "Sem histórico, você esquece de chamar quem ficou ano passado pra próxima temporada." },
  { icon: Percent, title: "Diária confusa", desc: "Alta, baixa, feriado, pacote — calcular tarifa virou pesadelo." },
  { icon: LineChart, title: "Sem dados de ocupação", desc: "Você não sabe qual quarto rende mais nem quais semanas ficam vazias." },
  { icon: CalendarX, title: "Sem reserva online", desc: "Hóspede quer reservar de noite, você responde de dia. Perde a venda pro concorrente." },
  { icon: MessageSquareWarning, title: "WhatsApp lotado", desc: "Confirmação, dúvida sobre café, valor, política de cancelamento — tudo manual." },
];

const STATS = [
  { value: "1.200+", label: "Pousadas ativas" },
  { value: "85k+", label: "Reservas/mês" },
  { value: "96%", label: "Taxa de retenção" },
  { value: "4.9★", label: "Avaliação média" },
];

const STEPS = [
  { n: "01", title: "Cadastre sua pousada", desc: "Configure nome, logo, quartos e tarifas em minutos." },
  { n: "02", title: "Personalize seu link", desc: "Seu link público em /reservar/suapousada pra divulgar." },
  { n: "03", title: "Hóspedes reservam online", desc: "Escolhem datas, veem quartos livres e fecham na hora." },
  { n: "04", title: "Gerencie e cresça", desc: "Painel completo com IA orientando próximas ações." },
];

const AI_CHECKS = [
  "Ocupação baixa no meio de semana",
  "Hóspedes recorrentes sumidos",
  "Quarto família ocioso",
  "Diárias de baixa temporada",
];

const PLANS = [
  { name: "Starter", price: 97, sub: "Pousada começando ou até 5 quartos", features: ["Até 5 quartos", "Reservas online", "Link público", "Cadastro de hóspedes", "Financeiro básico"] },
  { name: "Pro", price: 197, highlight: true, sub: "Pousada em crescimento", features: ["Até 20 quartos", "Tudo do Starter", "AI Growth Engine", "Relatórios avançados", "Suporte prioritário"] },
  { name: "Enterprise", price: 397, sub: "Redes e hotéis boutique", features: ["Quartos ilimitados", "Tudo do Pro", "Multi-unidade", "White-label", "Onboarding dedicado"] },
];

function LandingPage() {
  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A]">
      <header className="border-b border-black/5 bg-white/90 backdrop-blur sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: BRAND }}>
              <BedDouble className="w-4 h-4 text-white" />
            </div>
            <div className="leading-tight">
              <div className="font-bold tracking-tight">StayControl AI</div>
              <div className="text-[10px] text-black/50">para pousadas e hotéis boutique</div>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-6 text-sm">
            <a href="#modulos" className="text-black/70 hover:text-black">Módulos</a>
            <a href="#como" className="text-black/70 hover:text-black">Como funciona</a>
            <a href="#planos" className="text-black/70 hover:text-black">Planos</a>
            <Link to="/demo" className="text-black/70 hover:text-black">Demo</Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/entrar"><Button variant="ghost" size="sm">Entrar</Button></Link>
            <Link to="/entrar" search={{ tab: "signup" }}>
              <Button size="sm" style={{ backgroundColor: BRAND }} className="text-white hover:opacity-90">Criar conta</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-12 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--brand-light)] text-[var(--brand)] text-xs font-semibold mb-4">
              <Sparkles className="w-3 h-3" /> 14 dias grátis · sem cartão
            </div>
            <h1 className="text-4xl md:text-5xl font-bold tracking-tight leading-tight">
              Reservas e quartos da sua pousada <span style={{ color: BRAND }}>num só lugar</span>
            </h1>
            <p className="text-lg text-black/70 mt-4 max-w-lg">
              Mapa de ocupação, reservas online, hóspedes, financeiro e IA pra encher a baixa temporada — tudo num painel só.
            </p>
            <div className="flex flex-wrap gap-3 mt-6">
              <Link to="/entrar" search={{ tab: "signup" }}>
                <Button size="lg" style={{ backgroundColor: BRAND }} className="text-white hover:opacity-90">
                  Começar grátis <ArrowRight className="w-4 h-4 ml-2" />
                </Button>
              </Link>
              <a href="/reservar/vista-mar" target="_blank" rel="noreferrer">
                <Button size="lg" variant="outline">Ver reserva pública demo</Button>
              </a>
            </div>
            <div className="flex items-center gap-6 mt-8 text-xs text-black/60">
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5" style={{ color: BRAND }} /> Sem cartão</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5" style={{ color: BRAND }} /> Cancele quando quiser</div>
              <div className="flex items-center gap-1.5"><Check className="w-3.5 h-3.5" style={{ color: BRAND }} /> Suporte em PT-BR</div>
            </div>
          </div>
          <div className="relative">
            <div className="rounded-2xl overflow-hidden shadow-2xl border border-black/5 bg-white">
              <div className="px-4 py-2 border-b bg-slate-50 flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                <span className="ml-3 text-[11px] text-black/50">staycontrol.ai/app/reservas</span>
              </div>
              <div className="p-5 grid grid-cols-7 gap-1 text-[10px]">
                {Array.from({ length: 7 * 5 }).map((_, i) => {
                  const occ = (i * 37) % 100;
                  const bg = occ < 30 ? "bg-emerald-100" : occ < 70 ? "bg-amber-100" : "bg-[var(--brand)]/20";
                  return (
                    <div key={i} className={`h-10 rounded ${bg} flex items-center justify-center text-black/60`}>
                      {i % 7 === 0 ? "Std" : i % 7 === 3 ? "Mar" : ""}
                    </div>
                  );
                })}
              </div>
              <div className="px-5 pb-5 flex items-center justify-between text-xs">
                <span className="text-black/60">Ocupação semana</span>
                <span className="font-bold" style={{ color: BRAND }}>78%</span>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 bg-white rounded-xl shadow-lg border border-black/5 px-4 py-3 flex items-center gap-2">
              <Waves className="w-5 h-5" style={{ color: ACCENT }} />
              <div className="text-xs">
                <div className="font-semibold">Vista Mar Suíte</div>
                <div className="text-black/60">3 reservas confirmadas</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="bg-white border-y border-black/5">
        <div className="max-w-6xl mx-auto px-6 py-10 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {STATS.map((s) => (
            <div key={s.label}>
              <div className="text-3xl font-bold" style={{ color: BRAND }}>{s.value}</div>
              <div className="text-xs text-black/60 mt-1">{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* PAINS */}
      <section className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Cansou de operar a pousada na base do improviso?</h2>
            <p className="text-black/60 mt-3">Esses problemas todo dono de pousada conhece.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {PAINS.map((p) => (
              <div key={p.title} className="p-6 rounded-xl bg-white border border-black/5">
                <p.icon className="w-6 h-6 text-rose-500 mb-3" />
                <div className="font-semibold">{p.title}</div>
                <div className="text-sm text-black/60 mt-1">{p.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* MODULES */}
      <section id="modulos" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Tudo que sua pousada precisa</h2>
            <p className="text-black/60 mt-3">9 módulos integrados pra você parar de pular entre apps.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {MODULES.map((m) => (
              <div key={m.title} className="p-6 rounded-xl border border-black/5 hover:border-[var(--brand)]/30 hover:shadow-md transition bg-white">
                <div className="w-10 h-10 rounded-lg flex items-center justify-center mb-3" style={{ backgroundColor: "var(--brand-light)" }}>
                  <m.icon className="w-5 h-5" style={{ color: BRAND }} />
                </div>
                <div className="font-semibold">{m.title}</div>
                <div className="text-sm text-black/60 mt-1">{m.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section id="como" className="py-20">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Em 4 passos, sua pousada digital</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-5">
            {STEPS.map((s) => (
              <div key={s.n} className="p-6 rounded-xl bg-white border border-black/5">
                <div className="text-2xl font-bold" style={{ color: ACCENT }}>{s.n}</div>
                <div className="font-semibold mt-2">{s.title}</div>
                <div className="text-sm text-black/60 mt-1">{s.desc}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* AI GROWTH */}
      <section className="py-20 bg-gradient-to-br from-[var(--brand)] to-[var(--brand-mid)] text-white">
        <div className="max-w-6xl mx-auto px-6 grid md:grid-cols-2 gap-10 items-center">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold mb-4">
              <Brain className="w-3 h-3" /> AI Growth
            </div>
            <h2 className="text-3xl font-bold tracking-tight">Sua IA olha a ocupação e sugere o próximo passo</h2>
            <p className="text-white/80 mt-4">
              A IA cruza ocupação, reservas, hóspedes e temporada pra mostrar onde tem dinheiro na mesa.
            </p>
            <ul className="mt-6 space-y-2">
              {AI_CHECKS.map((c) => (
                <li key={c} className="flex items-center gap-2 text-sm">
                  <Check className="w-4 h-4" style={{ color: ACCENT }} /> {c}
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white/10 backdrop-blur rounded-2xl p-6 border border-white/10">
            <div className="flex items-center gap-2 text-xs opacity-80 mb-3">
              <Zap className="w-3.5 h-3.5" /> Insight detectado agora
            </div>
            <div className="text-lg font-semibold">5 hóspedes VIP sem reservar há +6 meses</div>
            <div className="text-sm opacity-80 mt-1">Disparar campanha pra próxima temporada pode recuperar até R$ 3.800.</div>
            <div className="mt-4 flex items-center gap-2 text-xs">
              <Star className="w-3.5 h-3.5" style={{ color: ACCENT }} />
              <span>Mensagem WhatsApp pronta com nome do hóspede</span>
            </div>
            <div className="mt-2 flex items-center gap-2 text-xs">
              <Clock className="w-3.5 h-3.5" style={{ color: ACCENT }} />
              <span>2 cliques pra disparar</span>
            </div>
          </div>
        </div>
      </section>

      {/* PLANS */}
      <section id="planos" className="py-20 bg-white">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold tracking-tight">Planos pra qualquer tamanho</h2>
            <p className="text-black/60 mt-3">Comece grátis. Mude de plano quando precisar.</p>
          </div>
          <div className="grid md:grid-cols-3 gap-5">
            {PLANS.map((p) => (
              <div key={p.name} className={`p-6 rounded-2xl border bg-white relative ${p.highlight ? "border-[var(--brand)] shadow-xl scale-105" : "border-black/10"}`}>
                {p.highlight && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-3 py-0.5 text-[10px] uppercase tracking-wider font-bold rounded-full" style={{ backgroundColor: ACCENT, color: "#000" }}>
                    Mais popular
                  </div>
                )}
                <div className="font-bold text-lg">{p.name}</div>
                <div className="text-sm text-black/60">{p.sub}</div>
                <div className="mt-4 flex items-baseline gap-1">
                  <span className="text-3xl font-bold">R$ {p.price}</span>
                  <span className="text-xs text-black/60">/mês</span>
                </div>
                <ul className="mt-5 space-y-2 text-sm">
                  {p.features.map((f) => (
                    <li key={f} className="flex items-center gap-2">
                      <Check className="w-4 h-4" style={{ color: BRAND }} /> {f}
                    </li>
                  ))}
                </ul>
                <Link to="/entrar" search={{ tab: "signup" }}>
                  <Button className="w-full mt-6" style={p.highlight ? { backgroundColor: BRAND, color: "#fff" } : {}} variant={p.highlight ? "default" : "outline"}>
                    Começar grátis
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20">
        <div className="max-w-3xl mx-auto px-6 text-center">
          <Building2 className="w-12 h-12 mx-auto mb-4" style={{ color: BRAND }} />
          <h2 className="text-3xl font-bold tracking-tight">Pronto pra organizar sua pousada?</h2>
          <p className="text-black/60 mt-3">14 dias grátis. Sem cartão. Cancele quando quiser.</p>
          <Link to="/entrar" search={{ tab: "signup" }} className="inline-block mt-6">
            <Button size="lg" style={{ backgroundColor: BRAND }} className="text-white hover:opacity-90">
              Criar minha conta <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
        </div>
      </section>

      <footer className="border-t border-black/5 bg-white py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-wrap items-center justify-between gap-3 text-xs text-black/60">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded flex items-center justify-center" style={{ backgroundColor: BRAND }}>
              <BedDouble className="w-3 h-3 text-white" />
            </div>
            <span className="font-semibold text-black">StayControl AI</span>
            <span>· © {new Date().getFullYear()}</span>
          </div>
          <div className="flex gap-4">
            <a href="#planos">Planos</a>
            <Link to="/demo">Demo</Link>
            <Link to="/entrar">Entrar</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
