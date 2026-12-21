import { describe, expect, it } from "vitest";
import { isCheckinComplete, mergeCheckinFields, normalizeArrivalTime, normalizeDocument, normalizePlate, type CheckinFields } from "@/lib/checkin-rules";

const empty: CheckinFields = { document: null, arrival_time: null, vehicle_plate: null, vehicle_declined: false };

describe("check-in digital", () => {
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
    expect(isCheckinComplete({ ...empty, document: "52998224725", arrival_time: "15:00" })).toBe(false);
    expect(isCheckinComplete({ ...empty, document: "52998224725", arrival_time: "15:00", vehicle_declined: true })).toBe(true);
    expect(isCheckinComplete({ ...empty, document: "52998224725", arrival_time: "15:00", vehicle_plate: "ABC1D23" })).toBe(true);
    expect(isCheckinComplete({ ...empty, arrival_time: "15:00", vehicle_declined: true })).toBe(false);
  });
  it("valor inválido não conclui o check-in nem apaga o que já estava salvo", () => {
    const saved = { ...empty, document: "52998224725" };
    const { fields, rejected } = mergeCheckinFields(saved, { document: "123", arrival_time: "99:99", vehicle_declined: true });
    expect(fields.document).toBe("52998224725");
    expect(fields.arrival_time).toBeNull();
    expect(rejected).toEqual(["document", "arrival_time"]);
    expect(isCheckinComplete(fields)).toBe(false);
  });
});
