import { describe, expect, it } from "vitest";
import { LANDING_DEFAULTS, resolveLanding } from "@/lib/landing";

describe("conteúdo da landing page", () => {
  it("usa os textos padrão quando nada foi salvo", () => {
    expect(resolveLanding({})).toEqual(LANDING_DEFAULTS);
    expect(resolveLanding(null)).toEqual(LANDING_DEFAULTS);
  });
  it("campo vazio volta para o padrão; campo preenchido é usado", () => {
    const r = resolveLanding({ hero: { headline: "Novo título", subtitle: "   " }, seo: { title: "" } });
    expect(r.hero.headline).toBe("Novo título");
    expect(r.hero.subtitle).toBe(LANDING_DEFAULTS.hero.subtitle);
    expect(r.seo.title).toBe(LANDING_DEFAULTS.seo.title);
  });
  it("sempre mostra 3 cards de benefícios, completando os vazios", () => {
    const r = resolveLanding({ benefits: { cards: [{ title: "A", text: "B" }] } });
    expect(r.benefits.cards).toHaveLength(3);
    expect(r.benefits.cards[0]).toEqual({ title: "A", text: "B" });
    expect(r.benefits.cards[1]).toEqual(LANDING_DEFAULTS.benefits.cards[1]);
  });
  it("respeita a lista de depoimentos salva, mesmo vazia, e limita a nota entre 1 e 5", () => {
    expect(resolveLanding({ testimonials: [] }).testimonials).toEqual([]);
    expect(resolveLanding({ testimonials: [{ name: "Ana", rating: 9, text: "Ótimo" }] }).testimonials).toEqual([{ name: "Ana", rating: 5, text: "Ótimo" }]);
  });
});
