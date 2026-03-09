import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

export interface CommentAttachment {
  name: string;
  url: string;
  type: string;
  size: number;
}

export interface TaskComment {
  id: string;
  taskId: string;
  userId: string;
  content: string;
  createdAt: string;
  authorName: string;
  authorRole: "admin" | "client";
  attachments: CommentAttachment[];
}

export function useTaskComments(taskId: string | null) {
  return useQuery({
    queryKey: ["task-comments", taskId],
    enabled: !!taskId,
    queryFn: async (): Promise<TaskComment[]> => {
      const { data: comments, error } = await supabase
        .from("task_comments")
        .select("*")
        .eq("task_id", taskId!)
        .order("created_at", { ascending: true });

      if (error) throw error;
      if (!comments || comments.length === 0) return [];

      const userIds = [...new Set(comments.map((c) => c.user_id))];
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", userIds);

      const { data: roles } = await supabase
        .from("user_roles")
        .select("user_id, role")
        .in("user_id", userIds);

      const profileMap = new Map(profiles?.map((p) => [p.id, p.full_name]) ?? []);
      const roleMap = new Map(roles?.map((r) => [r.user_id, r.role]) ?? []);

      return comments.map((c) => ({
        id: c.id,
        taskId: c.task_id,
        userId: c.user_id,
        content: c.content,
        createdAt: c.created_at,
        authorName: profileMap.get(c.user_id) || "User",
        authorRole: (roleMap.get(c.user_id) as "admin" | "client") || "client",
        attachments: (c.attachments as unknown as CommentAttachment[] | null) ?? [],
      }));
    },
  });
}

export function useAddComment() {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async ({
      taskId,
      content,
      attachments = [],
    }: {
      taskId: string;
      content: string;
      attachments?: CommentAttachment[];
    }) => {
      if (!user) throw new Error("Not authenticated");
      const { error } = await supabase.from("task_comments").insert([{
        task_id: taskId,
        user_id: user.id,
        content,
        attachments: attachments as unknown as import("@/integrations/supabase/types").Json,
      }]);
      if (error) throw error;
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["task-comments", variables.taskId] });
    },
  });
}

export function useDeleteComment() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ commentId, taskId }: { commentId: string; taskId: string }) => {
      const { error } = await supabase.from("task_comments").delete().eq("id", commentId);
      if (error) throw error;
      return { taskId };
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["task-comments", variables.taskId] });
    },
  });
}

export function useUploadCommentFile() {
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (file: File): Promise<CommentAttachment> => {
      if (!user) throw new Error("Not authenticated");
      const fileExt = file.name.split(".").pop();
      const uniqueName = `${crypto.randomUUID()}.${fileExt}`;
      const path = `comment-attachments/${user.id}/${uniqueName}`;

      const { error } = await supabase.storage
        .from("task-files")
        .upload(path, file, { upsert: false });
      if (error) throw error;

      const { data: urlData } = supabase.storage
        .from("task-files")
        .getPublicUrl(path);

      return {
        name: file.name,
        url: urlData.publicUrl,
        type: file.type,
        size: file.size,
      };
    },
  });
}
