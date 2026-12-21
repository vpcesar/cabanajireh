import { addDays, subDays, format, differenceInCalendarDays } from "date-fns";

const today = new Date();
const iso = (d: Date) => d.toISOString();
const ymd = (d: Date) => format(d, "yyyy-MM-dd");

export const demoCompany = {
  id: "demo-company",
  name: "Pousada Vista Mar",
  nome_fantasia: "Pousada Vista Mar",
  razao_social: "Vista Mar Hospedagem LTDA",
  slug: "vista-mar",
  cnpj: "12.345.678/0001-90",
  telefone_comercial: "(48) 4002-8922",
  whatsapp: "(48) 99876-5432",
  email_contato: "reservas@pousadavistamar.com.br",
  primary_color: "#0E7490",
  logo_url: "",
  plano: "profissional",
  status_cobranca: "ativo",
  ciclo: "mensal",
  valor_mensal: 197,
  trial_ate: ymd(addDays(today, 9)),
  endereco: { rua: "Av. Beira Mar, 1500", bairro: "Praia do Rosa", cidade: "Imbituba", estado: "SC", cep: "88780-000" },
  business_hours: {
    seg: { open: "07:00", close: "22:00" }, ter: { open: "07:00", close: "22:00" },
    qua: { open: "07:00", close: "22:00" }, qui: { open: "07:00", close: "22:00" },
    sex: { open: "07:00", close: "23:00" }, sab: { open: "07:00", close: "23:00" }, dom: { open: "07:00", close: "22:00" },
  },
};

export const demoCategories = [
  { id: "cat1", name: "Standard", sort_order: 1 },
  { id: "cat2", name: "Superior", sort_order: 2 },
  { id: "cat3", name: "Vista Mar", sort_order: 3 },
  { id: "cat4", name: "Família", sort_order: 4 },
];

// "service" entidade tratada como Quarto. price = diária; duration_minutes = 1440 (1 noite).
export const demoServices = [
  { id: "s1", category_id: "cat1", name: "Standard 101", description: "Casal, ar, frigobar", price: 320, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s2", category_id: "cat1", name: "Standard 102", description: "Casal, ar, frigobar", price: 320, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s3", category_id: "cat1", name: "Standard 103", description: "Twin, ar, frigobar", price: 300, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s4", category_id: "cat2", name: "Superior 201", description: "King, varanda, banheira", price: 480, duration_minutes: 1440, capacity: 2, featured: true },
  { id: "s5", category_id: "cat2", name: "Superior 202", description: "King, varanda", price: 460, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s6", category_id: "cat3", name: "Vista Mar Suíte 301", description: "King, vista frontal pro mar, hidro", price: 720, duration_minutes: 1440, capacity: 2, featured: true },
  { id: "s7", category_id: "cat3", name: "Vista Mar Suíte 302", description: "King, vista lateral pro mar", price: 680, duration_minutes: 1440, capacity: 2, featured: true },
  { id: "s8", category_id: "cat4", name: "Família Bangalô 1", description: "2 quartos, sala, varanda", price: 890, duration_minutes: 1440, capacity: 5, featured: false },
  { id: "s9", category_id: "cat4", name: "Família Bangalô 2", description: "2 quartos, sala, varanda", price: 890, duration_minutes: 1440, capacity: 5, featured: false },
  { id: "s10", category_id: "cat2", name: "Superior 203", description: "Queen, vista jardim", price: 420, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s11", category_id: "cat1", name: "Standard 104", description: "Casal, ar", price: 300, duration_minutes: 1440, capacity: 2, featured: false },
  { id: "s12", category_id: "cat4", name: "Família Bangalô 3", description: "2 quartos, sala, churrasqueira", price: 940, duration_minutes: 1440, capacity: 6, featured: false },
];

export const demoProfessionals = [
  { id: "p1", name: "Recepção Vista Mar", specialty: "Equipe de recepção e check-in", commission_type: "fixed", commission_value: 0, photo_url: "", service_ids: demoServices.map(s => s.id), faturamento_mes: 0 },
  { id: "p2", name: "Camila Recepcionista", specialty: "Atendimento diurno", commission_type: "fixed", commission_value: 0, photo_url: "", service_ids: demoServices.map(s => s.id), faturamento_mes: 0 },
  { id: "p3", name: "Roberto Gerente", specialty: "Operação e governança", commission_type: "fixed", commission_value: 0, photo_url: "", service_ids: demoServices.map(s => s.id), faturamento_mes: 0 },
];

const guestNames = [
  "João Pereira","Ana Almeida","Pedro Henrique","Bruna Costa","Felipe Rocha",
  "Gabriela Martins","Thiago Ribeiro","Renata Nunes","Vinicius Dias","Eduardo Pinto",
  "Marcos Vieira","Andréa Oliveira","Diego Carvalho","Renato Barros","Caio Mendes",
  "Igor Fernandes","Helena Cardoso","Daniel Ramos","Letícia Faria","Otávio Teixeira",
  "Rogério Castro","Wesley Antunes","Samuel Moura","Júlia Macedo","Roberta Pires",
  "Fernando Lopes","Murilo Tavares","Anderson Brito","Ricardo Sales","Vitor Hugo",
  "Mateus Ferraz","Davi Cunha","Henrique Borba","Joaquim Reis","Sérgio Andrade",
];

export const demoCustomers = guestNames.map((name, i) => {
  const tags: string[] = [];
  if (i % 6 === 0) tags.push("vip");
  if (i % 3 === 0) tags.push("recorrente");
  if (i > 28) tags.push("novo");
  if (i % 9 === 0) tags.push("alto_valor");
  const lastDays = i % 5 === 0 ? 95 + (i % 60) : (i % 40);
  const total = 1 + ((i * 2) % 8);
  return {
    id: `c${i + 1}`,
    name,
    phone: `(48) 9${String(1000 + i).padStart(4, "0")}-${String(2000 + i).padStart(4, "0")}`,
    email: `${name.toLowerCase().replace(/\s/g, ".")}@email.com`,
    notes: i % 5 === 0 ? "Prefere café da manhã na varanda" : i % 7 === 0 ? "Viaja com pet" : "",
    tags,
    total_appointments: total,
    last_appointment_at: iso(subDays(today, lastDays)),
    ticket_medio: 450 + (i * 23) % 400,
    total_gasto: total * (450 + (i * 23) % 400),
    favorite_service: demoServices[i % demoServices.length].name,
    favorite_professional: demoProfessionals[0].name,
    status: lastDays > 120 ? "inactive" : "active",
  };
});

// Reservas: status mapeados aos enums atuais
// reservado=agendado, confirmado=confirmado, hospedado=em_atendimento, checkout=concluido, cancelado=cancelado
const statuses = ["agendado","confirmado","em_atendimento","concluido","cancelado"] as const;

// ~180 reservas em janelas de até 5 noites distribuídas no histórico e próximo período
export const demoAppointments = Array.from({ length: 180 }).map((_, i) => {
  const dayOffset = (i % 60) - 35; // -35 .. +24
  const checkIn = addDays(new Date(today.getFullYear(), today.getMonth(), today.getDate()), dayOffset);
  const nights = 1 + (i % 5);
  const checkOut = addDays(checkIn, nights);
  // scheduled_at = check-in 14:00 (para compatibilidade com agenda/legado)
  const sched = new Date(checkIn); sched.setHours(14, 0, 0, 0);

  const svc = demoServices[i % demoServices.length];
  const prof = demoProfessionals[i % demoProfessionals.length];
  const cli = demoCustomers[i % demoCustomers.length];
  let status: typeof statuses[number];
  if (checkOut < today) {
    const r = i % 18;
    if (r === 0) status = "cancelado";
    else status = "concluido"; // checkout
  } else if (checkIn <= today && checkOut > today) {
    status = "em_atendimento"; // hospedado
  } else {
    status = (i % 3 === 0) ? "confirmado" : "agendado"; // reservado/confirmado
  }
  return {
    id: `a${i + 1}`,
    scheduled_at: iso(sched),
    check_in: ymd(checkIn),
    check_out: ymd(checkOut),
    nights,
    service_id: svc.id,
    service_name: svc.name,
    professional_id: prof.id,
    professional_name: prof.name,
    customer_id: cli.id,
    customer_name: cli.name,
    customer_phone: cli.phone,
    price: svc.price * nights,
    duration_minutes: nights * 1440,
    status,
    source: i % 3 === 0 ? "online" : "interno",
  };
});

export const demoFinancials = Array.from({ length: 60 }).map((_, i) => {
  const d = subDays(today, i % 35);
  const isIncome = i % 5 !== 0;
  return {
    id: `f${i + 1}`,
    date: ymd(d),
    type: isIncome ? "entrada" : "saida",
    category: isIncome
      ? ["Hospedagem","Café da manhã","Extras"][i % 3]
      : ["Aluguel","Lavanderia","Manutenção","Marketing","Folha","Outros"][i % 6],
    description: isIncome ? "Receitas do dia" : ["Aluguel mensal","Lavanderia","Reparo predial","Anúncio Instagram","Pagamento equipe","Material limpeza"][i % 6],
    amount: isIncome ? 980 + (i * 67) % 2400 : 280 + (i * 53) % 1800,
    status: "confirmado",
  };
});

export const demoTeamMembers = [
  { id: "t1", nome: "Você (Owner)", email: "owner@vistamar.com", role: "owner", ativo: true, ultimo_login: iso(today) },
  { id: "t2", nome: "Camila Recepção", email: "camila@vistamar.com", role: "recepcao", ativo: true, ultimo_login: iso(subDays(today, 1)) },
  { id: "t3", nome: "Roberto Gerente", email: "roberto@vistamar.com", role: "admin", ativo: true, ultimo_login: iso(today) },
  { id: "t4", nome: "Patrícia Financeiro", email: "patricia@vistamar.com", role: "financeiro", ativo: true, ultimo_login: iso(subDays(today, 3)) },
  { id: "t5", nome: "Diego Governança", email: "diego@vistamar.com", role: "recepcao", ativo: false, ultimo_login: iso(subDays(today, 30)) },
];

export const demoAIInsights = [
  {
    id: "ai1",
    type: "reativacao",
    priority: "alta",
    icon: "star",
    title: "6 hóspedes VIP sem voltar há +6 meses",
    description: "Hóspedes recorrentes que somam R$ 18.400 em diárias passadas. Disparar convite pra próxima temporada pode trazer até R$ 6.800.",
    impact_estimate: 6800,
    action_label: "Disparar campanha WhatsApp",
    whatsapp_message: "Olá {nome}! 🌊 Saudade da gente aqui na Pousada Vista Mar! Já tá montando os planos da próxima temporada? Tenho condição especial pra quem já ficou com a gente — me chama que eu te mando!",
    targets: ["João Pereira", "Marcos Vieira", "Renato Barros", "Fernando Lopes", "Henrique Borba", "Sérgio Andrade"],
  },
  {
    id: "ai2",
    type: "ocupacao",
    priority: "alta",
    icon: "clock",
    title: "Ocupação meio de semana abaixo de 40%",
    description: "Terça e quarta com média de 32% ocupados nas últimas 4 semanas. Pacote 'Fuga no Meio da Semana' com 20% off pode preencher quartos parados.",
    impact_estimate: 5200,
    action_label: "Criar pacote meio de semana",
    whatsapp_message: "🌊 PACOTE FUGA! Terça a quinta com 20% OFF na diária + café da manhã reforçado. Vagas limitadas. Reserve: link.pousadavistamar.com",
  },
  {
    id: "ai3",
    type: "demanda",
    priority: "media",
    icon: "sparkles",
    title: "Quarto família Bangalô 3 ocioso há 18 dias",
    description: "Sem reservas recentes. Anuncie como destaque pra grupos/famílias ou monte combo com café da manhã premium.",
    impact_estimate: 2800,
    action_label: "Destacar em campanhas",
  },
  {
    id: "ai4",
    type: "reativacao",
    priority: "media",
    icon: "users",
    title: "12 hóspedes sem reservar há +120 dias",
    description: "Mande convite com tarifa de baixa temporada antes que esqueçam da pousada.",
    impact_estimate: 3600,
    action_label: "Disparar reativação em massa",
    whatsapp_message: "Olá {nome}! Sentimos sua falta na Vista Mar. 🌅 Diárias de baixa temporada a partir de R$ 240. Válido até sexta. Reserve: link.pousadavistamar.com",
  },
  {
    id: "ai5",
    type: "performance",
    priority: "media",
    icon: "alert-circle",
    title: "Diárias de baixa temporada precisam de ajuste",
    description: "Quartos Standard com taxa de ocupação 38% nesse período. Considere flash sale ou pacote 3 noites pague 2.",
    impact_estimate: 4200,
    action_label: "Criar promoção",
  },
];

export function demoKpis() {
  return {
    todayAppointments: 6,
    weekAppointments: 38,
    monthAppointments: 142,
    faturamentoMes: 84600,
    monthIncome: 84600,
    monthExp: 22400,
    ticketMedio: 596,
    activeCustomers: 248,
    taxaOcupacao: 0.71,
    noShowRate: 0.03,
  };
}

export function demoTopServices() {
  const counts = new Map<string, number>();
  demoAppointments.forEach((a) => counts.set(a.service_name, (counts.get(a.service_name) ?? 0) + 1));
  return Array.from(counts.entries())
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 5);
}

export function demoWeeklyChart() {
  const today0 = new Date(); today0.setHours(0,0,0,0);
  return Array.from({ length: 14 }).map((_, i) => {
    const d = subDays(today0, 13 - i);
    const day = format(d, "dd/MM");
    const dow = d.getDay();
    // Pousada: picos no fim de semana
    const base = dow === 0 ? 9 : dow === 6 ? 11 : (dow === 5 ? 10 : 4 + (i % 4));
    return { day, count: base + (i % 3) };
  });
}

export function demoRevenueChart6m() {
  return [
    { month: "Jun", value: 64200 },
    { month: "Jul", value: 92800 },
    { month: "Ago", value: 88400 },
    { month: "Set", value: 71600 },
    { month: "Out", value: 79400 },
    { month: "Nov", value: 84600 },
  ];
}

// utilitário exposto pra outras telas
export const _ndays = differenceInCalendarDays;
