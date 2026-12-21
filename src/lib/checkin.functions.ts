import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { getAccessByToken, handleCheckinMessage } from "./checkin.server";

const Token = z.string().min(32).max(80).regex(/^[a-f0-9]+$/);

const MessageInput = z.object({
  token: Token,
  message: z.string().trim().min(1).max(1000),
  history: z.array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().max(1500) })).max(12).default([]),
});

/** Público: o token individual da reserva é a credencial. Nunca devolve dados de outras reservas. */
export const sendCheckinMessage = createServerFn({ method: "POST" })
  .inputValidator((d) => MessageInput.parse(d))
  .handler(async ({ data }) => handleCheckinMessage(data.token, data.message, data.history));

/** Público: regras e senha só são devolvidas para reserva com check-in concluído. */
export const getCheckinAccess = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ token: Token }).parse(d))
  .handler(async ({ data }) => getAccessByToken(data.token));
