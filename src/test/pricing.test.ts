import { describe, expect, it } from "vitest";
import { quoteStay } from "@/lib/pricing";

// 21/12/2026 é segunda-feira; 25/12/2026 é sexta-feira.
describe("valor da estadia", () => {
  it("cobra diária normal de segunda a quinta", () => {
    expect(quoteStay("2026-12-21", "2026-12-23", 300, 450)).toEqual({ nights: 2, weekendNights: 0, total: 600 });
  });
  it("cobra diária de fim de semana nas noites de sexta, sábado e domingo", () => {
    expect(quoteStay("2026-12-25", "2026-12-28", 300, 450)).toEqual({ nights: 3, weekendNights: 3, total: 1350 });
  });
  it("mistura diária normal e de fim de semana", () => {
    // quinta (normal) + sexta (fim de semana)
    expect(quoteStay("2026-12-24", "2026-12-26", 300, 450).total).toBe(750);
    // domingo (fim de semana) + segunda (normal)
    expect(quoteStay("2026-12-27", "2026-12-29", 300, 450).total).toBe(750);
  });
  it("usa a diária normal quando não há diária de fim de semana", () => {
    expect(quoteStay("2026-12-25", "2026-12-27", 300, null).total).toBe(600);
  });
  it("não cobra nada se o check-out não for depois do check-in", () => {
    expect(quoteStay("2026-12-25", "2026-12-25", 300, 450).total).toBe(0);
  });
});
