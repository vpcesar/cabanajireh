export const AI_MODEL = "gemini-2.5-flash" as const;
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${AI_MODEL}:generateContent`;

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

type GeminiErrorKind = "missing_key" | "invalid_key" | "model_unavailable" | "rate_limited" | "empty_response" | "invalid_response" | "request_failed" | "network";

class GeminiError extends Error {
  constructor(readonly kind: GeminiErrorKind, readonly status?: number) {
    super(kind);
    this.name = "GeminiError";
  }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ text?: string }> };
  }>;
}

/** O Gemini exige que a conversa comece pelo usuário e alterne os papéis. */
function geminiContents(messages: AiMessage[]) {
  const turns = messages.filter((message) => message.role !== "system");
  const firstUser = turns.findIndex((message) => message.role === "user");
  const contents: Array<{ role: "user" | "model"; parts: Array<{ text: string }> }> = [];

  for (const message of firstUser >= 0 ? turns.slice(firstUser) : []) {
    const role = message.role === "assistant" ? "model" : "user";
    const previous = contents.at(-1);
    if (previous?.role === role) previous.parts.push({ text: message.content });
    else contents.push({ role, parts: [{ text: message.content }] });
  }
  return contents;
}

/** Chama a API oficial do Gemini e devolve o texto completo. `json: true` exige resposta em objeto JSON. */
export async function completeText(messages: AiMessage[], opts: { json?: boolean } = {}): Promise<string> {
  const apiKey = process.env["GEMINI_API_KEY"]?.trim();
  if (!apiKey) throw new GeminiError("missing_key");

  const system = messages.filter((message) => message.role === "system").map((message) => message.content).join("\n\n");
  const body = {
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    contents: geminiContents(messages),
    generationConfig: {
      ...(opts.json ? { responseMimeType: "application/json" } : {}),
    },
  };

  let response: Response;
  try {
    response = await fetch(GEMINI_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
      body: JSON.stringify(body),
    });
  } catch {
    throw new GeminiError("network");
  }

  if (!response.ok) {
    const details = await response.text();
    if (response.status === 429) throw new GeminiError("rate_limited", response.status);
    if (response.status === 404) throw new GeminiError("model_unavailable", response.status);
    if (response.status === 401 || response.status === 403 || (response.status === 400 && /api.?key/i.test(details))) {
      throw new GeminiError("invalid_key", response.status);
    }
    throw new GeminiError("request_failed", response.status);
  }

  let data: GeminiResponse;
  try {
    data = await response.json() as GeminiResponse;
  } catch {
    throw new GeminiError("invalid_response");
  }
  const text = (data.candidates?.[0]?.content?.parts ?? []).map((part) => part.text ?? "").join("").trim();
  if (!text) throw new GeminiError("empty_response");
  return text;
}

/** Mensagem segura para o usuário, sem expor a chave nem detalhes da resposta do provedor. */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof GeminiError) {
    console.error("[ai] Gemini", error.kind, error.status ?? "sem status");
    if (error.kind === "missing_key") return "A chave do Google Gemini não foi configurada. Adicione GEMINI_API_KEY nas configurações do projeto.";
    if (error.kind === "invalid_key") return "O Google Gemini não aceitou a chave configurada. Confira GEMINI_API_KEY e as permissões da API.";
    if (error.kind === "model_unavailable") return "O modelo gemini-2.5-flash não está disponível para esta chave no momento.";
    if (error.kind === "rate_limited") return "O limite de uso da API do Google Gemini foi atingido. Aguarde um instante ou confira sua cota.";
    if (error.kind === "empty_response" || error.kind === "invalid_response") return "A IA não retornou uma resposta utilizável. Tente novamente.";
    if (error.kind === "network") return "Não foi possível conectar ao Google Gemini. Verifique a conexão e tente novamente.";
    return "O Google Gemini não conseguiu responder agora. Tente novamente em instantes.";
  }
  console.error("[ai] erro inesperado", error);
  return "Não foi possível concluir a solicitação.";
}
