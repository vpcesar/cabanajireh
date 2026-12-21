// Sistema exclusivo da Cabanas Jireh (single-tenant): um único endereço público de reservas.
export const SITE_NAME = "Cabanas Jireh";
export const SITE_SLUG = "cabanas-jireh";
export const SITE_CITY = "Piraí-RJ";

/** Monta o link do WhatsApp (Brasil) com mensagem pronta. */
export function whatsappLink(phone: string | null | undefined, text: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits && !digits.startsWith("55")) digits = "55" + digits;
  return `https://wa.me/${digits}?text=${encodeURIComponent(text)}`;
}
