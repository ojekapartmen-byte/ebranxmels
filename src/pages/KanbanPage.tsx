import { KanbanColumn } from "@/components/dashboard/KanbanColumn";
import { useTasks } from "@/hooks/useTasks";
import { TaskStatus } from "@/types/dashboard";
import { useAuth } from "@/contexts/AuthContext";
import { Plus } from "lucide-react";

const statuses: TaskStatus[] = ["todo", "in-progress", "review", "done"];

export default function KanbanPage() {
  const { role } = useAuth();
  const { data: tasks = [], isLoading } = useTasks();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Kanban Board</h1>
          <p className="mt-1 text-sm text-muted-foreground">Drag and manage tasks across stages</p>
        </div>
        {role === "admin" && (
          <button className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        )}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4 -mx-4 px-4 md:mx-0 md:px-0">
        {statuses.map((status, i) => (
          <KanbanColumn
            key={status}
            status={status}
            tasks={tasks.filter((t) => t.status === status)}
            index={i}
          />
        ))}
      </div>
    </div>
  );
}
