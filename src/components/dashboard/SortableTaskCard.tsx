import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { Task } from "@/types/dashboard";
import { TaskCard } from "./TaskCard";
import { GripVertical } from "lucide-react";

interface Props {
  task: Task;
  onEdit?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onView?: (task: Task) => void;
  canEdit?: boolean;
}

export function SortableTaskCard({ task, onEdit, onDelete, onView, canEdit }: Props) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: task.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`relative transition-shadow ${
        isDragging ? "z-50 opacity-80 shadow-xl scale-[1.02] rounded-xl" : ""
      }`}
    >
      {canEdit && (
        <button
          {...attributes}
          {...listeners}
          className="absolute left-1 top-1/2 -translate-y-1/2 z-10 flex h-8 w-6 items-center justify-center rounded text-muted-foreground/50 hover:text-muted-foreground touch-none"
          onClick={(e) => e.stopPropagation()}
        >
          <GripVertical className="h-4 w-4" />
        </button>
      )}
      <div className={canEdit ? "pl-5" : ""}>
        <TaskCard
          task={task}
          onEdit={onEdit}
          onDelete={onDelete}
          onView={onView}
          canEdit={canEdit}
        />
      </div>
    </div>
  );
}
