import { GatewayError, streamChatCompletion } from "@lovable.dev/ai-gateway";

export const AI_MODEL = "google/gemini-3.8-flash" as const;

export interface AiMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

/** Chama o modelo em streaming e devolve o texto completo. `json: true` exige resposta em objeto JSON. */
export async function completeText(messages: AiMessage[], opts: { json?: boolean } = {}): Promise<string> {
  const stream = await streamChatCompletion({
    model: AI_MODEL,
    messages,
    ...(opts.json ? { response_format: { type: "json_object" as const } } : {}),
  });
  let text = "";
  for await (const event of stream) {
    if ("choices" in event) text += event.choices[0]?.delta?.content ?? "";
  }
  return text.trim();
}

/** Mensagem segura para o usuário a partir de um erro do gateway de IA. */
export function aiErrorMessage(error: unknown): string {
  if (error instanceof GatewayError) {
    console.error("[ai]", error.code, error.httpStatus, error.ids);
    if (error.code === "payment_required") return "Os créditos de IA do workspace acabaram. Adicione créditos para voltar a usar o assistente.";
    if (error.code === "rate_limited") return "Muitas solicitações à IA agora. Aguarde um instante e tente de novo.";
    return "A IA não conseguiu responder agora. Tente novamente em instantes.";
  }
  console.error("[ai] erro inesperado", error);
  return "Não foi possível concluir a solicitação.";
}
