import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { suggestAnswer, summarize, writeGuestMessage } from "./assistant.server";

// Todas exigem login; os dados são lidos com a sessão do usuário (RLS), então só a equipe enxerga reservas.

export const assistantSummary = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ period: z.enum(["hoje", "semana"]) }).parse(d))
  .handler(async ({ data, context }) => summarize(context.supabase, data.period));

export const assistantGuestMessage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) =>
    z.object({
      reservationId: z.string().uuid(),
      kind: z.enum(["cobranca", "boas_vindas", "checkout", "avaliacao"]),
      origin: z.string().url().max(200),
    }).parse(d),
  )
  .handler(async ({ data, context }) =>
    writeGuestMessage(context.supabase, data.reservationId, data.kind, new URL(data.origin).origin),
  );

export const assistantAnswer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d) => z.object({ question: z.string().trim().min(3).max(1000) }).parse(d))
  .handler(async ({ data, context }) => suggestAnswer(context.supabase, data.question));
