import { describe, expect, it } from "vitest";
import {
  EMPTY_CHECKIN, formatFirstName, isCheckinComplete, mergeCheckinFields, normalizeArrivalTime, normalizeDocument, normalizePlate,
  parseCheckinDados, type CheckinFields,
} from "@/lib/checkin-rules";

const empty: CheckinFields = EMPTY_CHECKIN;
const base: CheckinFields = { ...empty, document: "52998224725", arrival_time: "15:00", vehicle_declined: true };

describe("check-in digital", () => {
  it("exibe somente a inicial do primeiro nome em maiúscula", () => {
    expect(formatFirstName("VINICIUS SILVA")).toBe("Vinicius");
    expect(formatFirstName("maria")).toBe("Maria");
    expect(formatFirstName("  JOÃO  ")).toBe("João");
  });
  it("aceita CPF válido e recusa CPF com dígito errado", () => {
    expect(normalizeDocument("529.982.247-25")).toBe("52998224725");
    expect(normalizeDocument("529.982.247-26")).toBeNull();
    expect(normalizeDocument("111.111.111-11")).toBeNull();
  });
  it("aceita outro documento (RG/passaporte)", () => {
    expect(normalizeDocument("FX123456")).toBe("FX123456");
    expect(normalizeDocument("12")).toBeNull();
  });
  it("normaliza horário de chegada", () => {
    expect(normalizeArrivalTime("15h")).toBe("15:00");
    expect(normalizeArrivalTime("9:30")).toBe("09:30");
    expect(normalizeArrivalTime("25:00")).toBeNull();
  });
  it("aceita placa antiga e Mercosul", () => {
    expect(normalizePlate("abc-1234")).toBe("ABC1234");
    expect(normalizePlate("ABC1D23")).toBe("ABC1D23");
    expect(normalizePlate("1234")).toBeNull();
  });
  it("só conclui com documento, horário e placa informada ou dispensada", () => {
    expect(isCheckinComplete({ ...empty, document: "52998224725", arrival_time: "15:00" }, 1)).toBe(false);
    expect(isCheckinComplete(base, 1)).toBe(true);
    expect(isCheckinComplete({ ...base, vehicle_declined: false, vehicle_plate: "ABC1D23" }, 1)).toBe(true);
    expect(isCheckinComplete({ ...base, document: null }, 1)).toBe(false);
  });
  it("reserva para 2 hóspedes só conclui com o acompanhante e o documento dele", () => {
    expect(isCheckinComplete(base, 2)).toBe(false);
    const named = mergeCheckinFields(base, { companions: [{ name: "Ana Souza" }] }).fields;
    expect(isCheckinComplete(named, 2)).toBe(false);
    const withDoc = mergeCheckinFields(named, { companions: [{ name: "ana souza", document: "FX123456" }] }).fields;
    expect(withDoc.companions).toEqual([{ name: "Ana Souza", document: "FX123456", no_document: false }]);
    expect(isCheckinComplete(withDoc, 2)).toBe(true);
  });
  it("acompanhante sem documento (criança) e hóspede que vai sozinho também concluem", () => {
    const child = mergeCheckinFields(base, { companions: [{ name: "Léo", no_document: true }] }).fields;
    expect(isCheckinComplete(child, 2)).toBe(true);
    const alone = mergeCheckinFields(base, { companions_done: true }).fields;
    expect(isCheckinComplete(alone, 2)).toBe(true);
    expect(isCheckinComplete(base, null)).toBe(false);
  });
  it("documento inválido de acompanhante é recusado e não conclui", () => {
    const { fields, rejected } = mergeCheckinFields(base, { companions: [{ name: "Ana", document: "529.982.247-26" }] });
    expect(rejected).toEqual(["companion_document"]);
    expect(fields.companions[0]?.document).toBeNull();
    expect(isCheckinComplete(fields, 2)).toBe(false);
  });
  it("valor inválido não conclui o check-in nem apaga o que já estava salvo", () => {
    const saved = { ...empty, document: "52998224725" };
    const { fields, rejected } = mergeCheckinFields(saved, { document: "123", arrival_time: "99:99", vehicle_declined: true });
    expect(fields.document).toBe("52998224725");
    expect(fields.arrival_time).toBeNull();
    expect(rejected).toEqual(["document", "arrival_time"]);
    expect(isCheckinComplete(fields, 1)).toBe(false);
  });
  it("lê os dados salvos e usa as colunas antigas quando o JSON está vazio", () => {
    const legacy = { guest_document: "52998224725", arrival_time: "15:00", vehicle_plate: null, vehicle_declined: true };
    expect(parseCheckinDados({}, legacy)).toEqual(base);
    expect(parseCheckinDados({ companions: [{ name: "Ana", document: "FX123456" }, { foo: 1 }], vehicle_model: "Onix" }).companions).toHaveLength(1);
  });
});
