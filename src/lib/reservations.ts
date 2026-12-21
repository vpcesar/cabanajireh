export const RESERVATION_STATUSES = ["pendente", "confirmada", "checkin_concluido", "cancelada"] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const STATUS_INFO: Record<string, { label: string; cls: string }> = {
  pendente: { label: "Pendente", cls: "bg-amber-100 text-amber-800" },
  confirmada: { label: "Confirmada", cls: "bg-emerald-100 text-emerald-800" },
  checkin_concluido: { label: "Check-in concluído", cls: "bg-cyan-100 text-cyan-800" },
  cancelada: { label: "Cancelada", cls: "bg-rose-100 text-rose-700" },
};

export function statusInfo(status: string | null | undefined) {
  return STATUS_INFO[status ?? ""] ?? { label: status ?? "—", cls: "bg-slate-100 text-slate-700" };
}

export const isActiveStatus = (s: string | null | undefined) => s !== "cancelada" && s !== "cancelado" && s !== "faltou";
