// Regras do check-in digital: o que precisa ser coletado e quando ele é concluído.
// A senha da fechadura só é liberada pelo servidor depois que isCheckinComplete() for verdadeiro.
export interface CheckinFields {
  document: string | null;
  arrival_time: string | null;
  vehicle_plate: string | null;
  vehicle_declined: boolean;
}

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

export interface MergeResult {
  fields: CheckinFields;
  /** Campos que o hóspede informou mas não passaram na validação. */
  rejected: Array<"document" | "arrival_time" | "vehicle_plate">;
}

/** Junta o que já estava salvo com o que foi extraído da conversa; valores inválidos nunca substituem os salvos. */
export function mergeCheckinFields(current: CheckinFields, extracted: Record<string, unknown>): MergeResult {
  const fields = { ...current };
  const rejected: MergeResult["rejected"] = [];
  const given = (v: unknown) => typeof v === "string" && v.trim() !== "";

  if (given(extracted["document"])) {
    const doc = normalizeDocument(extracted["document"]);
    if (doc) fields.document = doc; else rejected.push("document");
  }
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
  return { fields, rejected };
}

/** Documento e horário são obrigatórios; a placa é opcional, mas o hóspede precisa informar ou dispensar. */
export function isCheckinComplete(f: CheckinFields): boolean {
  return !!f.document && !!f.arrival_time && (!!f.vehicle_plate || f.vehicle_declined);
}
