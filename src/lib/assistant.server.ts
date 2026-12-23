import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { aiErrorMessage, completeText } from "./ai.server";
import { SITE_NAME, SITE_SLUG } from "./site";
import type { AssistantResult, MessageKind } from "./assistant-types";
import { resolveLanding } from "./landing";
import { formatFirstName } from "./checkin-rules";

type Db = SupabaseClient<Database>;

const brazilDate = (offsetDays = 0) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(Date.now() + offsetDays * 86_400_000));
const brl = (n: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(n);
const br = (d: string | null) => (d ? d.split("-").reverse().join("/") : "—");

async function loadCompany(db: Db) {
  const { data, error } = await db.from("company").select("id, nome_fantasia, name, whatsapp, pix_key, pix_holder, landing").eq("slug", SITE_SLUG).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("Empresa não encontrada");
  return data;
}

async function run(system: string, user: string): Promise<AssistantResult> {
  try {
    const text = await completeText([{ role: "system", content: system }, { role: "user", content: user }]);
    return text ? { ok: true, text } : { ok: false, error: "A IA não retornou resposta. Tente novamente." };
  } catch (e) {
    return { ok: false, error: aiErrorMessage(e) };
  }
}

const BASE = `Você é o assistente de gestão da ${SITE_NAME}, hospedagem em chalés e lofts em Piraí-RJ. Escreva em português do Brasil. Use apenas os dados fornecidos; nunca invente reservas, valores, regras ou comodidades.`;

export async function summarize(db: Db, period: "hoje" | "semana"): Promise<AssistantResult> {
  const company = await loadCompany(db);
  const from = brazilDate();
  const to = brazilDate(period === "hoje" ? 0 : 6);
  const cols = "customer_name, service_name, check_in, check_out, nights, price, status, guests, arrival_time";
  const base = () => db.from("appointment").select(cols).eq("company_id", company.id).eq("is_block", false);
  const [arrivals, departures, pending] = await Promise.all([
    base().gte("check_in", from).lte("check_in", to).neq("status", "cancelada").order("check_in").limit(100),
    base().gte("check_out", from).lte("check_out", to).neq("status", "cancelada").order("check_out").limit(100),
    base().eq("status", "pendente").gte("check_out", from).order("check_in").limit(100),
  ]);
  if (arrivals.error ?? departures.error ?? pending.error) throw arrivals.error ?? departures.error ?? pending.error;

  const line = (r: NonNullable<typeof arrivals.data>[number]) =>
    `- ${r.customer_name} | ${r.service_name} | ${br(r.check_in)} a ${br(r.check_out)} | ${brl(Number(r.price ?? 0))} | ${r.status}${r.arrival_time ? ` | chegada ${r.arrival_time}` : ""}`;
  const block = (title: string, rows: NonNullable<typeof arrivals.data>) =>
    `${title} (${rows.length}):\n${rows.length ? rows.map(line).join("\n") : "- nenhuma"}`;

  const data = [
    `Período: ${period === "hoje" ? `hoje (${br(from)})` : `${br(from)} a ${br(to)}`}`,
    block("Chegadas", arrivals.data ?? []),
    block("Saídas", departures.data ?? []),
    block("Pagamentos pendentes", pending.data ?? []),
    `Total pendente: ${brl((pending.data ?? []).reduce((s, r) => s + Number(r.price ?? 0), 0))}`,
  ].join("\n\n");

  return run(
    `${BASE}\nResuma para o proprietário, em texto simples e curto, com três partes: Chegadas, Saídas e Pagamentos pendentes. Cite nomes, acomodações, datas e valores exatamente como nos dados e termine com uma linha "Atenção:" indicando o que priorizar. Sem markdown.`,
    data,
  );
}

const FIXED_MESSAGE_TEMPLATES = {
  cobranca: `Olá, *{primeiroNome}*! 😊
Seu cantinho na *Cabanas Jireh* está pré-reservado:

• *Acomodação:* {acomodacao}
• *Datas:* {checkIn} a {checkOut}
• *Valor:* {valor}

Para garantir suas datas, é só finalizar via PIX:
*Chave:* {chavePix}

Assim que transferir, me manda o comprovante aqui que já confirmo sua reserva! 🌿`,
  boas_vindas: `Que alegria receber você, *{primeiroNome}*! Sua reserva no *{acomodacao}* está *confirmada* ({checkIn} a {checkOut}). ✨

Para agilizar sua chegada e liberar a *senha da fechadura*, faça seu check-in rápido aqui:
{linkCheckin}

📍 *Como chegar em Piraí:*
{linkMapa}

Qualquer dúvida no caminho, é só chamar por aqui. Nos vemos em breve!`,
} as const;

const KIND_BRIEF: Record<MessageKind, string> = {
  cobranca: "Cobrança amigável do PIX pendente.",
  boas_vindas: "Boas-vindas com check-in digital e link do mapa.",
  checkout: "Lembrete gentil de check-out: informe a data de saída e peça para seguir as regras de saída da acomodação, se houver.",
  avaliacao: "Pós-estadia: agradeça a hospedagem e peça uma avaliação sincera, convidando a voltar.",
};

const WHATSAPP_STYLE = `Regras obrigatórias:
- Escreva em português do Brasil, com tom cordial, humano e natural.
- Use exatamente o primeiro nome fornecido, que já tem apenas a inicial maiúscula; nunca o coloque em caixa alta.
- Não gere parágrafos longos nem paredão de texto. Preserve as linhas em branco e os bullets do modelo.
- Copie valores, datas, chave PIX e links exatamente como fornecidos.
- Deixe cada link sozinho em sua própria linha, sem texto ou pontuação ao redor, para facilitar o toque no celular.
- Não inclua explicações sobre rotas ou sobre a Rodovia Presidente Dutra; para como chegar, use somente o link do mapa.
- Use somente a formatação de WhatsApp indicada, com asteriscos simples para negrito. Sem cabeçalhos, blocos de código ou comentários fora da mensagem.`;

export async function writeGuestMessage(db: Db, reservationId: string, kind: MessageKind, origin: string): Promise<AssistantResult> {
  const company = await loadCompany(db);
  const { data: r, error } = await db.from("appointment")
    .select("customer_name, service_id, service_name, check_in, check_out, nights, price, status, checkin_token")
    .eq("id", reservationId).eq("company_id", company.id).eq("is_block", false).maybeSingle();
  if (error) throw error;
  if (!r) return { ok: false, error: "Reserva não encontrada." };
  const { data: svc } = await db.from("service").select("rules").eq("id", r.service_id).maybeSingle();

  const loc = resolveLanding(company.landing).location;
  const firstName = formatFirstName(r.customer_name);

  const data = [
    `Hóspede: ${r.customer_name}`,
    `Primeiro nome (use exatamente esta grafia): ${firstName}`,
    `Acomodação: ${r.service_name}`,
    `Período: ${br(r.check_in)} a ${br(r.check_out)} (${r.nights ?? "?"} noites)`,
    `Valor total: ${brl(Number(r.price ?? 0))}`,
    `Status: ${r.status}`,
    kind === "cobranca" ? `Chave PIX: ${company.pix_key ?? "(não cadastrada — peça para combinar o pagamento)"}` : "",
    kind === "boas_vindas" ? `Link de check-in digital: ${origin}/checkin/${r.checkin_token}` : "",
    kind === "boas_vindas" ? `Link do mapa: ${loc.maps_url}` : "",
    kind === "checkout" && svc?.rules ? `Regras da acomodação: ${svc.rules}` : "",
  ].filter(Boolean).join("\n");

  const fixedTemplate = kind === "cobranca" || kind === "boas_vindas" ? FIXED_MESSAGE_TEMPLATES[kind] : null;
  const prompt = fixedTemplate
    ? `${BASE}\nEscreva UMA mensagem de WhatsApp pronta para enviar ao hóspede. Substitua somente os campos entre chaves pelos dados fornecidos e reproduza exatamente o modelo abaixo, inclusive emojis, asteriscos, bullets, pontuação e linhas em branco. Não acrescente nem remova frases, seções ou assinatura.\n\nMODELO:\n${fixedTemplate}\n\n${WHATSAPP_STYLE}`
    : `${BASE}\nEscreva UMA mensagem de WhatsApp pronta para enviar ao hóspede, com até 8 linhas, chamando-o pelo primeiro nome e assinando "${company.nome_fantasia ?? company.name}". Objetivo: ${KIND_BRIEF[kind]}\n\n${WHATSAPP_STYLE}`;

  return run(prompt, data);
}

export async function suggestAnswer(db: Db, question: string): Promise<AssistantResult> {
  const company = await loadCompany(db);
  const { data: rooms, error } = await db.from("service")
    .select("name, room_type, capacity, price, weekend_price, description, amenities, rules")
    .eq("company_id", company.id).eq("active", true).order("name").limit(50);
  if (error) throw error;

  const info = (rooms ?? []).map((a) => [
    `Acomodação: ${a.name} (${a.room_type === "loft" ? "Loft" : "Chalé"}) — até ${a.capacity} hóspedes`,
    `Diária: ${brl(Number(a.price))}${a.weekend_price != null ? `; sexta, sábado e domingo: ${brl(Number(a.weekend_price))}` : ""}`,
    a.description ? `Descrição: ${a.description}` : "",
    a.amenities.length ? `Comodidades: ${a.amenities.join(", ")}` : "",
    a.rules ? `Regras: ${a.rules}` : "",
  ].filter(Boolean).join("\n")).join("\n\n");

  return run(
    `${BASE}\nO proprietário recebeu a dúvida de um hóspede. Sugira uma resposta curta de WhatsApp, cordial, pronta para enviar. Se a informação não estiver nos dados, diga que vai confirmar e retorna — não invente. Pagamento é por PIX e a reserva é feita direto, sem taxas de intermediários. Sem markdown.\n\nDados cadastrados:\n${info || "Nenhuma acomodação cadastrada."}`,
    `Dúvida do hóspede: ${question}`,
  );
}
