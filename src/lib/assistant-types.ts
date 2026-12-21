export type AssistantResult = { ok: true; text: string } | { ok: false; error: string };
export type MessageKind = "cobranca" | "boas_vindas" | "checkout" | "avaliacao";
