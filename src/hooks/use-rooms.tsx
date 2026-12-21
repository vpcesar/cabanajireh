import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { RoomOption } from "@/components/reservation-dialog";

/** Acomodações ativas, para o calendário e os formulários de reserva. */
export function useRooms(companyId: string | undefined) {
  return useQuery({
    queryKey: ["rooms", companyId],
    enabled: !!companyId,
    queryFn: async (): Promise<RoomOption[]> => {
      const { data, error } = await supabase
        .from("service")
        .select("id,name,price,weekend_price,capacity")
        .eq("company_id", companyId!)
        .eq("active", true)
        .order("name");
      if (error) throw error;
      return (data ?? []).map((r) => ({ ...r, price: Number(r.price), weekend_price: r.weekend_price == null ? null : Number(r.weekend_price) }));
    },
  });
}
