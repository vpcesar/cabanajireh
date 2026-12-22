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
  it("preserva a apresentação antiga quando a seção não foi salva", () => {
    expect(resolveLanding({ hero: { headline: "Salvo anteriormente" } }).stays).toEqual(LANDING_DEFAULTS.stays);
  });
  it("usa os campos editados das acomodações e completa campos vazios", () => {
    const stays = resolveLanding({ stays: { title: "Nossas cabanas", subtitle: "Escolha seu refúgio", cards: [
      { title: "Cabana", text: "Descrição nova", image_url: "https://example.com/cabana.jpg", tags: ["Vista", "", "Sossego"], cta_label: "Consultar datas" },
    ] } }).stays;
    expect(stays.title).toBe("Nossas cabanas");
    expect(stays.subtitle).toBe("Escolha seu refúgio");
    expect(stays.cards[0]).toEqual({ title: "Cabana", text: "Descrição nova", image_url: "https://example.com/cabana.jpg", tags: ["Vista", "Privacidade", "Sossego"], cta_label: "Consultar datas" });
    expect(stays.cards[1]).toEqual(LANDING_DEFAULTS.stays.cards[1]);
  });

});
