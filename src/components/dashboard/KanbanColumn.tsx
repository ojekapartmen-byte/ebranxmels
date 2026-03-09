import { Task, TaskStatus } from "@/types/dashboard";
import { TaskCard } from "./TaskCard";
import { motion } from "framer-motion";

const statusConfig: Record<TaskStatus, { label: string; dotClass: string }> = {
  todo: { label: "To Do", dotClass: "bg-status-todo" },
  "in-progress": { label: "In Progress", dotClass: "bg-status-progress" },
  review: { label: "Review", dotClass: "bg-status-review" },
  done: { label: "Done", dotClass: "bg-status-done" },
};

interface KanbanColumnProps {
  status: TaskStatus;
  tasks: Task[];
  index: number;
  onEditTask?: (task: Task) => void;
  onDeleteTask?: (task: Task) => void;
  onViewTask?: (task: Task) => void;
  canEdit?: boolean;
}

export function KanbanColumn({ status, tasks, index, onEditTask, onDeleteTask, onViewTask, canEdit }: KanbanColumnProps) {
  const config = statusConfig[status];
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className="flex min-w-[280px] flex-col rounded-xl border border-border bg-surface-2 p-3"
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
      <div className="flex flex-col gap-2.5 flex-1">
        {tasks.map((task) => (
          <TaskCard
            key={task.id}
            task={task}
            onEdit={onEditTask}
            onDelete={onDeleteTask}
            onView={onViewTask}
            canEdit={canEdit}
          />
        ))}
        {tasks.length === 0 && (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border p-6">
            <p className="text-xs text-muted-foreground">No tasks</p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
