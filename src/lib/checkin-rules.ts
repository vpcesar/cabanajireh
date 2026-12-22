// Regras do check-in digital: o que precisa ser coletado e quando ele é concluído.
// A senha da fechadura só é liberada pelo servidor depois que isCheckinComplete() for verdadeiro.
export interface Companion {
  name: string;
  document: string | null;
  /** O hóspede informou que a pessoa não tem documento (ex.: criança). */
  no_document: boolean;
}

/** Formato salvo em appointment.checkin_dados. */
export interface CheckinFields {
  document: string | null;
  companions: Companion[];
  /** O hóspede confirmou que a lista de acompanhantes está completa (ou que vai sozinho). */
  companions_done: boolean;
  arrival_time: string | null;
  vehicle_plate: string | null;
  vehicle_model: string | null;
  vehicle_declined: boolean;
}

export const EMPTY_CHECKIN: CheckinFields = {
  document: null, companions: [], companions_done: false,
  arrival_time: null, vehicle_plate: null, vehicle_model: null, vehicle_declined: false,
};

export const MAX_COMPANIONS = 10;

function isValidCpf(digits: string): boolean {
  if (!/^\d{11}$/.test(digits) || /^(\d)\1{10}$/.test(digits)) return false;
  const calc = (len: number) => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(digits[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };
  return calc(9) === Number(digits[9]) && calc(10) === Number(digits[10]);
}

/** CPF (11 dígitos válidos) ou outro documento com 5 a 20 letras/números (RG, passaporte). */
export function normalizeDocument(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[\s.\-/]/g, "").toUpperCase();
  if (/^\d{11}$/.test(clean)) return isValidCpf(clean) ? clean : null;
  return /^[A-Z0-9]{5,20}$/.test(clean) ? clean : null;
}

/** Horário no formato 24h "HH:MM". */
export function normalizeArrivalTime(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const m = value.trim().match(/^(\d{1,2})[:hH](\d{2})?$/);
  if (!m) return null;
  const h = Number(m[1]);
  const min = Number(m[2] ?? "0");
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** Placa brasileira: antiga (ABC1234) ou Mercosul (ABC1D23). */
export function normalizePlate(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const clean = value.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z]{3}\d[A-Z0-9]\d{2}$/.test(clean) ? clean : null;
}

const given = (v: unknown): v is string => typeof v === "string" && v.trim() !== "";
const record = (v: unknown): Record<string, unknown> =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {};
const cleanName = (v: unknown): string | null => {
  if (!given(v)) return null;
  const name = v.trim().replace(/\s+/g, " ").slice(0, 80);
  return name.length >= 2 ? name : null;
};

interface LegacyColumns {
  guest_document: string | null;
  arrival_time: string | null;
  vehicle_plate: string | null;
  vehicle_declined: boolean;
}

/** Lê appointment.checkin_dados com segurança; reservas antigas caem nas colunas avulsas. */
export function parseCheckinDados(raw: unknown, legacy?: LegacyColumns): CheckinFields {
  const r = record(raw);
  const str = (v: unknown) => (given(v) ? v.trim() : null);
  const companions = (Array.isArray(r["companions"]) ? r["companions"] : [])
    .map(record)
    .flatMap((c): Companion[] => {
      const name = cleanName(c["name"]);
      return name ? [{ name, document: str(c["document"]), no_document: c["no_document"] === true }] : [];
    })
    .slice(0, MAX_COMPANIONS);
  return {
    document: str(r["document"]) ?? legacy?.guest_document ?? null,
    companions,
    companions_done: r["companions_done"] === true,
    arrival_time: str(r["arrival_time"]) ?? legacy?.arrival_time ?? null,
    vehicle_plate: str(r["vehicle_plate"]) ?? legacy?.vehicle_plate ?? null,
    vehicle_model: str(r["vehicle_model"]),
    vehicle_declined: r["vehicle_declined"] === true || legacy?.vehicle_declined === true,
  };
}

export type RejectedField = "document" | "companion_document" | "arrival_time" | "vehicle_plate";

export interface MergeResult {
  fields: CheckinFields;
  /** Campos que o hóspede informou mas não passaram na validação. */
  rejected: RejectedField[];
}

/** Junta o que já estava salvo com o que foi extraído da conversa; valores inválidos nunca substituem os salvos. */
export function mergeCheckinFields(current: CheckinFields, extracted: Record<string, unknown>): MergeResult {
  const fields: CheckinFields = { ...current, companions: current.companions.map((c) => ({ ...c })) };
  const rejected: RejectedField[] = [];

  if (given(extracted["document"])) {
    const doc = normalizeDocument(extracted["document"]);
    if (doc) fields.document = doc; else rejected.push("document");
  }

  for (const item of Array.isArray(extracted["companions"]) ? extracted["companions"] : []) {
    const c = record(item);
    const name = cleanName(c["name"]);
    if (!name) continue;
    let target = fields.companions.find((x) => x.name.toLowerCase() === name.toLowerCase());
    if (!target) {
      if (fields.companions.length >= MAX_COMPANIONS) continue;
      target = { name, document: null, no_document: false };
      fields.companions.push(target);
    }
    if (given(c["document"])) {
      const doc = normalizeDocument(c["document"]);
      if (doc) { target.document = doc; target.no_document = false; }
      else if (!rejected.includes("companion_document")) rejected.push("companion_document");
    } else if (c["no_document"] === true && !target.document) {
      target.no_document = true;
    }
  }
  if (extracted["companions_done"] === true) fields.companions_done = true;

  if (given(extracted["arrival_time"])) {
    const time = normalizeArrivalTime(extracted["arrival_time"]);
    if (time) fields.arrival_time = time; else rejected.push("arrival_time");
  }
  if (given(extracted["vehicle_plate"])) {
    const plate = normalizePlate(extracted["vehicle_plate"]);
    if (plate) { fields.vehicle_plate = plate; fields.vehicle_declined = false; } else rejected.push("vehicle_plate");
  } else if (extracted["vehicle_declined"] === true && !fields.vehicle_plate) {
    fields.vehicle_declined = true;
  }
  if (given(extracted["vehicle_model"])) fields.vehicle_model = extracted["vehicle_model"].trim().slice(0, 40);
  return { fields, rejected };
}

/** Acompanhantes que ainda precisam de documento (ou da confirmação de que não têm). */
export const companionsMissingDocument = (f: CheckinFields) => f.companions.filter((c) => !c.document && !c.no_document);

/**
 * Acompanhantes resolvidos: a lista cobre o número de hóspedes da reserva (ou o hóspede disse que está completa)
 * e cada um tem documento ou foi declarado sem documento.
 */
export function companionsResolved(f: CheckinFields, guests: number | null): boolean {
  const listed = f.companions_done || (guests != null && f.companions.length >= guests - 1);
  return listed && companionsMissingDocument(f).length === 0;
}

/** Documento do titular, acompanhantes e horário são obrigatórios; a placa é opcional, mas o hóspede precisa informar ou dispensar. */
export function isCheckinComplete(f: CheckinFields, guests: number | null): boolean {
  return !!f.document && companionsResolved(f, guests) && !!f.arrival_time && (!!f.vehicle_plate || f.vehicle_declined);
}

/** Primeiro nome para exibição: somente a inicial maiúscula, inclusive quando o cadastro está em caixa alta. */
export function formatFirstName(fullName: string | null | undefined): string {
  const first = fullName?.trim().split(/\s+/)[0] ?? "";
  return first ? first.charAt(0).toLocaleUpperCase("pt-BR") + first.slice(1).toLocaleLowerCase("pt-BR") : "hóspede";
}

/** Acolhimento enquanto a reserva aguarda confirmação, sem falar de pagamento. */
export const pendingGreeting = (firstName: string) =>
  `Olá, ${firstName}! Tudo pronto para o seu descanso em Piraí. Assim que a sua reserva estiver confirmada, o nosso assistente libera aqui mesmo o check-in rápido para você enviar os dados dos hóspedes e receber a senha de acesso.`;

/** Primeira mensagem da IA para reserva confirmada (usada na tela e salva no histórico). */
export const confirmedGreeting = (firstName: string, accommodation: string) =>
  `Olá, ${firstName}! Sua reserva no ${accommodation} está confirmada. Vamos fazer seu check-in em poucos passos. Para começar, qual é o CPF (ou outro documento) do titular da reserva?`;
