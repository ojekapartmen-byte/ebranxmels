import { useState, useRef, useEffect } from "react";
import { Task } from "@/types/dashboard";
import { useTaskComments, useAddComment, useDeleteComment } from "@/hooks/useTaskComments";
import { useAuth } from "@/contexts/AuthContext";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Calendar,
  Flag,
  Link,
  Paperclip,
  Send,
  Trash2,
  MessageSquare,
  Shield,
  User,
} from "lucide-react";
import { format, parseISO } from "date-fns";

const categoryStyles: Record<string, string> = {
  design: "bg-category-design/10 category-design",
  development: "bg-category-dev/10 category-dev",
  security: "bg-category-security/10 category-security",
  seo: "bg-category-seo/10 category-seo",
};

const priorityColors: Record<string, string> = {
  low: "text-muted-foreground",
  medium: "text-status-review",
  high: "text-destructive",
  urgent: "text-destructive",
};

const statusLabels: Record<string, string> = {
  todo: "To Do",
  "in-progress": "In Progress",
  review: "Review",
  done: "Done",
};

interface Props {
  task: Task | null;
  open: boolean;
  onOpenChange: (v: boolean) => void;
}

export function TaskDetailDialog({ task, open, onOpenChange }: Props) {
  const { user, role } = useAuth();
  const isAdmin = role === "admin";

  const { data: comments = [], isLoading: commentsLoading } = useTaskComments(task?.id ?? null);
  const addComment = useAddComment();
  const deleteComment = useDeleteComment();

  const [draft, setDraft] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom when new comments appear
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [comments.length]);

  const handleSend = () => {
    const content = draft.trim();
    if (!content || !task) return;
    addComment.mutate({ taskId: task.id, content }, {
      onSuccess: () => setDraft(""),
    });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      handleSend();
    }
  };

  if (!task) return null;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg flex flex-col p-0 gap-0"
      >
        {/* Cover image */}
        {task.coverImageUrl && (
          <div className="h-36 w-full overflow-hidden shrink-0">
            <img
              src={task.coverImageUrl}
              alt="cover"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        <div className="flex flex-col flex-1 overflow-hidden">
          {/* Header */}
          <SheetHeader className="px-6 pt-5 pb-3 shrink-0">
            <div className="flex items-center gap-2 mb-1">
              <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${categoryStyles[task.category]}`}>
                {task.category}
              </span>
              <span className="text-[10px] font-medium text-muted-foreground bg-secondary rounded px-1.5 py-0.5">
                {statusLabels[task.status]}
              </span>
            </div>
            <SheetTitle className="text-left text-base leading-snug">{task.title}</SheetTitle>
          </SheetHeader>

          {/* Meta + description */}
          <div className="px-6 pb-3 shrink-0 space-y-2.5">
            <p className="text-sm text-muted-foreground leading-relaxed">{task.description}</p>

            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              {task.dueDate && (
                <span className="flex items-center gap-1">
                  <Calendar className="h-3.5 w-3.5" />
                  {task.dueDate}
                </span>
              )}
              <span className="flex items-center gap-1">
                <Flag className={`h-3.5 w-3.5 ${priorityColors[task.priority]}`} />
                <span className="capitalize">{task.priority}</span>
              </span>
              {task.assignee && (
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {task.assignee}
                </span>
              )}
            </div>

            {task.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {task.tags.map((tag) => (
                  <span key={tag} className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-mono text-muted-foreground">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            {task.linkUrl && (
              <a
                href={task.linkUrl}
                target="_blank"
                rel="noreferrer"
                className="flex items-center gap-1 text-xs text-primary hover:underline truncate"
              >
                <Link className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{task.linkUrl.replace(/^https?:\/\//, "")}</span>
              </a>
            )}

            {task.attachments && task.attachments.length > 0 && (
              <div className="space-y-1">
                {task.attachments.map((att) => (
                  <a
                    key={att.url}
                    href={att.url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground transition-colors"
                  >
                    <Paperclip className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{att.name}</span>
                  </a>
                ))}
              </div>
            )}

            <div className="border-t border-border pt-3 flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <MessageSquare className="h-3.5 w-3.5" />
              Comments
              <span className="ml-1 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] text-muted-foreground font-bold">
                {comments.length}
              </span>
            </div>
          </div>

          {/* Comment thread */}
          <ScrollArea className="flex-1 px-6 pb-2" ref={scrollRef as any}>
            {commentsLoading ? (
              <div className="flex justify-center py-6">
                <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
              </div>
            ) : comments.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <MessageSquare className="h-8 w-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm text-muted-foreground">No comments yet.</p>
                <p className="text-xs text-muted-foreground/60 mt-0.5">Be the first to comment!</p>
              </div>
            ) : (
              <div className="space-y-3 pb-2">
                {comments.map((c) => {
                  const isOwn = c.userId === user?.id;
                  const canDelete = isOwn || isAdmin;
                  return (
                    <div key={c.id} className={`flex gap-2.5 ${isOwn ? "flex-row-reverse" : ""}`}>
                      {/* Avatar */}
                      <div className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                        c.authorRole === "admin"
                          ? "bg-primary/15 text-primary"
                          : "bg-secondary text-muted-foreground"
                      }`}>
                        {c.authorName.charAt(0).toUpperCase()}
                      </div>

                      <div className={`flex-1 min-w-0 ${isOwn ? "items-end" : "items-start"} flex flex-col gap-0.5`}>
                        <div className={`flex items-center gap-1.5 ${isOwn ? "flex-row-reverse" : ""}`}>
                          <span className="text-[11px] font-semibold text-foreground">
                            {isOwn ? "You" : c.authorName}
                          </span>
                          {c.authorRole === "admin" && (
                            <span className="inline-flex items-center gap-0.5 rounded px-1 py-0 text-[9px] font-semibold bg-primary/10 text-primary">
                              <Shield className="h-2.5 w-2.5" />
                              Admin
                            </span>
                          )}
                          <span className="text-[10px] text-muted-foreground">
                            {format(parseISO(c.createdAt), "MMM d, HH:mm")}
                          </span>
                        </div>

                        <div className={`flex items-end gap-1.5 ${isOwn ? "flex-row-reverse" : ""}`}>
                          <div className={`rounded-xl px-3 py-2 text-sm leading-relaxed max-w-[240px] break-words ${
                            isOwn
                              ? "bg-primary text-primary-foreground rounded-tr-sm"
                              : "bg-secondary text-foreground rounded-tl-sm"
                          }`}>
                            {c.content}
                          </div>
                          {canDelete && (
                            <button
                              onClick={() => deleteComment.mutate({ commentId: c.id, taskId: task.id })}
                              className="opacity-0 group-hover:opacity-100 hover:opacity-100 text-muted-foreground hover:text-destructive transition-all shrink-0 p-0.5 rounded"
                              title="Delete comment"
                            >
                              <Trash2 className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </ScrollArea>

          {/* Composer */}
          <div className="px-6 pb-5 pt-3 shrink-0 border-t border-border bg-background">
            <div className="flex gap-2 items-end">
              <Textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Write a comment… (Ctrl+Enter to send)"
                className="resize-none min-h-[70px] text-sm"
              />
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!draft.trim() || addComment.isPending}
                className="shrink-0"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}
