import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Report } from "@/types/dashboard";

export function useReports() {
  return useQuery({
    queryKey: ["reports"],
    queryFn: async (): Promise<Report[]> => {
      const { data, error } = await supabase
        .from("reports")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((r) => ({
        id: r.id,
        title: r.title,
        category: r.category as Report["category"],
        createdAt: r.created_at,
        summary: r.summary || "",
        status: r.status as Report["status"],
      }));
    },
  });
}
