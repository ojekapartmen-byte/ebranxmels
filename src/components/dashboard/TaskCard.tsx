import { Task } from "@/types/dashboard";
import { Calendar, Flag, Pencil, Trash2, Link, Paperclip, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskComments } from "@/hooks/useTaskComments";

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

interface Props {
  task: Task;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onView?: (task: Task) => void;
  canEdit?: boolean;
}

function CommentCount({ taskId }: { taskId: string }) {
  const { data: comments = [] } = useTaskComments(taskId);
  if (comments.length === 0) return null;
  return (
    <span className="flex items-center gap-1 text-muted-foreground">
      <MessageSquare className="h-3 w-3" />
      {comments.length}
    </span>
  );
}

export function TaskCard({ task, onEdit, onDelete, onView, canEdit }: Props) {
  return (
    <div
      className="rounded-xl border border-border bg-card transition-all hover:shadow-md hover:border-primary/30 group overflow-hidden cursor-pointer"
      onClick={() => onView?.(task)}
    >
      {/* Cover image */}
      {task.coverImageUrl && (
        <div className="h-28 w-full overflow-hidden">
          <img
            src={task.coverImageUrl}
            alt="cover"
            className="w-full h-full object-cover"
          />
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${categoryStyles[task.category]}`}>
            {task.category}
          </span>
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            {canEdit && (
              <>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                  onClick={() => onEdit?.(task)}
                >
                  <Pencil className="h-3 w-3" />
                </Button>
                <Button
                  size="icon"
                  variant="ghost"
                  className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive"
                  onClick={() => onDelete?.(task)}
                >
                  <Trash2 className="h-3 w-3" />
                </Button>
              </>
            )}
            <Flag className={`h-3.5 w-3.5 ${priorityColors[task.priority]}`} />
          </div>
        </div>

        <h4 className="mt-2.5 text-sm font-semibold text-foreground leading-snug">{task.title}</h4>
        <p className="mt-1 text-xs text-muted-foreground line-clamp-2">{task.description}</p>

        {/* Link */}
        {task.linkUrl && (
          <a
            href={task.linkUrl}
            target="_blank"
            rel="noreferrer"
            className="mt-2 flex items-center gap-1 text-[10px] text-primary hover:underline truncate"
            onClick={(e) => e.stopPropagation()}
          >
            <Link className="h-3 w-3 shrink-0" />
            <span className="truncate">{task.linkUrl.replace(/^https?:\/\//, "")}</span>
          </a>
        )}

        <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground flex-wrap">
          {task.dueDate && (
            <span className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              {task.dueDate}
            </span>
          )}

          {task.attachments && task.attachments.length > 0 && (
            <span className="flex items-center gap-1">
              <Paperclip className="h-3 w-3" />
              {task.attachments.length} file{task.attachments.length !== 1 ? "s" : ""}
            </span>
          )}

          <CommentCount taskId={task.id} />

          <div className="flex gap-1 flex-wrap">
            {task.tags.slice(0, 2).map((tag) => (
              <span key={tag} className="rounded bg-secondary px-1.5 py-0.5 font-mono">
                {tag}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
