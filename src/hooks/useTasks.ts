import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Task, TaskAttachment } from "@/types/dashboard";

export function useTasks() {
  return useQuery({
    queryKey: ["tasks"],
    queryFn: async (): Promise<Task[]> => {
      const { data, error } = await supabase
        .from("tasks")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      return (data || []).map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description || "",
        category: t.category as Task["category"],
        status: t.status as Task["status"],
        priority: t.priority as Task["priority"],
        assignee: t.assignee || "Admin",
        dueDate: t.due_date || "",
        createdAt: t.created_at,
        tags: t.tags || [],
        linkUrl: t.link_url || undefined,
        coverImageUrl: t.cover_image_url || undefined,
        attachments: (t.attachments as unknown as TaskAttachment[]) || [],
      }));
    },
  });
}
