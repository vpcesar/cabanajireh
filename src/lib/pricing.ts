// Regra da Cabanas Jireh: noites de sexta, sábado e domingo usam a diária de fim de semana.
// O valor oficial é calculado no banco (função quote_stay); este cálculo espelha a regra para exibição.
export const WEEKEND_NIGHTS: readonly number[] = [5, 6, 0];

export interface StayQuote {
  nights: number;
  weekendNights: number;
  total: number;
}

export function quoteStay(
  checkIn: string,
  checkOut: string,
  price: number,
  weekendPrice?: number | null,
): StayQuote {
  const start = new Date(`${checkIn}T00:00:00Z`).getTime();
  const end = new Date(`${checkOut}T00:00:00Z`).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    return { nights: 0, weekendNights: 0, total: 0 };
  }
  const nights = Math.round((end - start) / 86_400_000);
  const weekend = weekendPrice == null ? price : weekendPrice;
  let weekendNights = 0;
  let total = 0;
  for (let i = 0; i < nights; i++) {
    const dow = new Date(start + i * 86_400_000).getUTCDay();
    if (WEEKEND_NIGHTS.includes(dow)) {
      weekendNights++;
      total += weekend;
    } else {
      total += price;
    }
  }
  return { nights, weekendNights, total };
}
