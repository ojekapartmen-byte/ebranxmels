import { useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Task, TaskAttachment } from "@/types/dashboard";
import { toast } from "@/hooks/use-toast";

type TaskInput = {
  title: string;
  description: string;
  category: Task["category"];
  status: Task["status"];
  priority: Task["priority"];
  assignee: string;
  dueDate: string;
  tags: string[];
  linkUrl?: string;
  coverImageUrl?: string;
  attachments?: TaskAttachment[];
};

export function useCreateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: TaskInput) => {
      const { data: { user } } = await supabase.auth.getUser();
      const insertPayload = {
        title: input.title,
        description: input.description,
        category: input.category,
        status: input.status,
        priority: input.priority,
        assignee: input.assignee,
        due_date: input.dueDate || null,
        tags: input.tags,
        created_by: user?.id,
        link_url: input.linkUrl || null,
        cover_image_url: input.coverImageUrl || null,
        attachments: (input.attachments || []) as unknown as import("@/integrations/supabase/types").Json,
      };
      const { data, error } = await supabase.from("tasks").insert(insertPayload
      }).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task created", description: "New task added to the board." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

export function useUpdateTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: TaskInput & { id: string }) => {
      const { data, error } = await supabase.from("tasks").update({
        title: input.title,
        description: input.description,
        category: input.category,
        status: input.status,
        priority: input.priority,
        assignee: input.assignee,
        due_date: input.dueDate || null,
        tags: input.tags,
        link_url: input.linkUrl || null,
        cover_image_url: input.coverImageUrl || null,
        attachments: (input.attachments || []) as unknown as import("@/integrations/supabase/types").Json,
        updated_at: new Date().toISOString(),
      }).eq("id", id).select().single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task updated", description: "Changes saved successfully." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

export function useUpdateTaskStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Task["status"] }) => {
      const { error } = await supabase.from("tasks").update({
        status,
        updated_at: new Date().toISOString(),
      }).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["tasks"] });
      toast({ title: "Task deleted", description: "Task removed from the board." });
    },
    onError: (err: Error) => {
      toast({ title: "Error", description: err.message, variant: "destructive" });
    },
  });
}

// Upload a file to task-files bucket and return public URL
export async function uploadTaskFile(file: File, taskId: string): Promise<TaskAttachment> {
  const ext = file.name.split(".").pop();
  const path = `${taskId}/${Date.now()}-${file.name}`;
  const { error } = await supabase.storage.from("task-files").upload(path, file, { upsert: false });
  if (error) throw error;
  const { data: { publicUrl } } = supabase.storage.from("task-files").getPublicUrl(path);
  return {
    name: file.name,
    url: publicUrl,
    size: file.size,
    type: file.type,
    uploadedAt: new Date().toISOString(),
  };
}

// Upload a cover image to task-covers bucket and return public URL
export async function uploadTaskCover(file: File, taskId: string): Promise<string> {
  const ext = file.name.split(".").pop();
  const path = `${taskId}/cover-${Date.now()}.${ext}`;
  const { error } = await supabase.storage.from("task-covers").upload(path, file, { upsert: true });
  if (error) throw error;
  const { data: { publicUrl } } = supabase.storage.from("task-covers").getPublicUrl(path);
  return publicUrl;
}
