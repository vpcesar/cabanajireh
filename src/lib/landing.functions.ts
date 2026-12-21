import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { LANDING_DEFAULTS, resolveLanding, type LandingContent } from "./landing";
import { SITE_SLUG } from "./site";

export interface LandingData {
  landing: LandingContent;
  whatsapp: string | null;
}

/** Leitura pública da landing page (SSR). Usa a chave pública; só colunas seguras. */
export const getLandingData = createServerFn({ method: "GET" }).handler(async (): Promise<LandingData> => {
  try {
    const url = process.env["SUPABASE_URL"];
    const key = process.env["SUPABASE_PUBLISHABLE_KEY"];
    if (!url || !key) throw new Error("backend não configurado");
    const supabasePublic = createClient<Database>(url, key, {
      auth: { storage: undefined, persistSession: false, autoRefreshToken: false },
      global: {
        fetch: (input, init) => {
          const h = new Headers(init?.headers);
          if (key.startsWith("sb_") && h.get("Authorization") === `Bearer ${key}`) h.delete("Authorization");
          h.set("apikey", key);
          return fetch(input, { ...init, headers: h });
        },
      },
    });
    const { data, error } = await supabasePublic
      .from("company").select("landing, whatsapp").eq("slug", SITE_SLUG).maybeSingle();
    if (error) throw error;
    return { landing: resolveLanding(data?.landing), whatsapp: data?.whatsapp ?? null };
  } catch (e) {
    console.error("[landing] usando textos padrão:", e);
    return { landing: LANDING_DEFAULTS, whatsapp: null };
  }
});
