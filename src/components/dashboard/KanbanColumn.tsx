import { Task, TaskStatus } from "@/types/dashboard";
import { TaskCard } from "./TaskCard";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { SortableTaskCard } from "./SortableTaskCard";

const statusConfig: Record<TaskStatus, { label: string; dotClass: string }> = {
  todo: { label: "To Do", dotClass: "bg-status-todo" },
  "in-progress": { label: "In Progress", dotClass: "bg-status-progress" },
  review: { label: "Review", dotClass: "bg-status-review" },
  done: { label: "Done", dotClass: "bg-status-done" },
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  onEditTask?: (task: Task) => void;
  onDeleteTask?: (task: Task) => void;
  onViewTask?: (task: Task) => void;
  canEdit?: boolean;
}

export function KanbanColumn({ status, tasks, onEditTask, onDeleteTask, onViewTask, canEdit }: KanbanColumnProps) {
  const config = statusConfig[status];
  const { setNodeRef, isOver } = useDroppable({ id: status });

  return (
    <div
      ref={setNodeRef}
      className={`flex flex-col rounded-xl border bg-surface-2 p-3 transition-colors duration-200 min-h-[200px] ${
        isOver ? "border-primary/50 bg-primary/5" : "border-border"
      }`}
    >
      <div className="mb-3 flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <div className={`h-2.5 w-2.5 rounded-full ${config.dotClass}`} />
          <span className="text-xs font-semibold text-foreground">{config.label}</span>
        </div>
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-muted-foreground">
          {tasks.length}
        </span>
      </div>
      <SortableContext items={tasks.map(t => t.id)} strategy={verticalListSortingStrategy}>
        <div className="flex flex-col gap-2.5 flex-1">
          {tasks.map((task) => (
            <SortableTaskCard
              key={task.id}
              task={task}
              onEdit={onEditTask}
              onDelete={onDeleteTask}
              onView={onViewTask}
              canEdit={canEdit}
            />
          ))}
          {tasks.length === 0 && (
            <div className={`flex flex-1 items-center justify-center rounded-lg border border-dashed p-6 transition-colors ${
              isOver ? "border-primary/40 bg-primary/5" : "border-border"
            }`}>
              <p className="text-xs text-muted-foreground">
                {isOver ? "Drop here" : "No tasks"}
              </p>
            </div>
          )}
        </div>
      </SortableContext>
    </div>
  );
}
