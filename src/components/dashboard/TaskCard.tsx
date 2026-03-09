import { Task } from "@/types/dashboard";
import { Calendar, Flag, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  canEdit?: boolean;
}

export function TaskCard({ task, onEdit, onDelete, canEdit }: Props) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md hover:border-primary/30 group">
      <div className="flex items-start justify-between gap-2">
        <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${categoryStyles[task.category]}`}>
          {task.category}
        </span>
        <div className="flex items-center gap-1">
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
      <div className="mt-3 flex items-center gap-3 text-[10px] text-muted-foreground">
        {task.dueDate && (
          <span className="flex items-center gap-1">
            <Calendar className="h-3 w-3" />
            {task.dueDate}
          </span>
        )}
        <div className="flex gap-1">
          {task.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="rounded bg-secondary px-1.5 py-0.5 font-mono">
              {tag}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
