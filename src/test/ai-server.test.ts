import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AI_MODEL, aiErrorMessage, completeText, type AiMessage } from "@/lib/ai.server";

const originalKey = process.env["GEMINI_API_KEY"];
const messages: AiMessage[] = [
  { role: "system", content: "Responda em português." },
  { role: "assistant", content: "Saudação inicial fora do histórico da API." },
  { role: "user", content: "Olá" },
  { role: "assistant", content: "Como posso ajudar?" },
  { role: "user", content: "Quero fazer check-in." },
];

function mockGemini(body: unknown, status = 200) {
  const fetchMock = vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

beforeEach(() => {
  process.env["GEMINI_API_KEY"] = "chave-de-teste";
});

afterEach(() => {
  vi.unstubAllGlobals();
  if (originalKey === undefined) delete process.env["GEMINI_API_KEY"];
  else process.env["GEMINI_API_KEY"] = originalKey;
});

describe("integração direta com o Google Gemini", () => {
  it("usa o endpoint e o modelo pedidos, envia a chave só no cabeçalho e adapta a conversa", async () => {
    const fetchMock = mockGemini({ candidates: [{ content: { parts: [{ text: "Check-in " }, { text: "iniciado." }] } }] });

    await expect(completeText(messages, { json: true })).resolves.toBe("Check-in iniciado.");

    const call = fetchMock.mock.calls[0];
    expect(call).toBeDefined();
    const [url, init] = call!;
    expect(url).toBe(`https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`);
    expect(AI_MODEL).toBe("gemini-3.5-flash-lite");
    expect(String(url)).not.toContain("chave-de-teste");
    expect(new Headers(init?.headers).get("x-goog-api-key")).toBe("chave-de-teste");

    const body = JSON.parse(String(init?.body)) as {
      systemInstruction: { parts: Array<{ text: string }> };
      contents: Array<{ role: string; parts: Array<{ text: string }> }>;
      generationConfig: { responseMimeType: string };
    };
    expect(body.systemInstruction.parts[0]?.text).toBe("Responda em português.");
    expect(body.contents.map((turn) => turn.role)).toEqual(["user", "model", "user"]);
    expect(body.contents[0]?.parts[0]?.text).toBe("Olá");
    expect(body.generationConfig.responseMimeType).toBe("application/json");
  });

  it("informa quando a chave não está configurada e não chama a API", async () => {
    delete process.env["GEMINI_API_KEY"];
    const fetchMock = mockGemini({});

    const error = await completeText(messages).catch((reason: unknown) => reason);
    expect(aiErrorMessage(error)).toContain("não foi configurada");
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("traduz limite de cota e chave recusada para mensagens amigáveis", async () => {
    mockGemini({ error: { message: "Quota exceeded" } }, 429);
    const rateError = await completeText(messages).catch((reason: unknown) => reason);
    expect(aiErrorMessage(rateError)).toContain("limite de uso");

    mockGemini({ error: { message: "Forbidden" } }, 403);
    const keyError = await completeText(messages).catch((reason: unknown) => reason);
    expect(aiErrorMessage(keyError)).toContain("não aceitou a chave");
  });

  it("trata resposta vazia sem devolver detalhes internos", async () => {
    mockGemini({ candidates: [] });
    const error = await completeText(messages).catch((reason: unknown) => reason);
    expect(aiErrorMessage(error)).toBe("A IA não retornou uma resposta utilizável. Tente novamente.");
  });
});
