import { useState } from "react";
import { useTasks } from "@/hooks/useTasks";
import { useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { useAuth } from "@/contexts/AuthContext";
import { Task } from "@/types/dashboard";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { motion } from "framer-motion";
import { Calendar, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const categoryDot: Record<string, string> = {
  design: "bg-category-design",
  development: "bg-category-dev",
  security: "bg-category-security",
  seo: "bg-category-seo",
};

export default function SchedulePage() {
  const { data: tasks = [], isLoading } = useTasks();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const handleEditSubmit = (values: TaskFormValues) => {
    if (!editingTask) return;
    const parsedTags = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
    updateTask.mutate(
      { id: editingTask.id, ...values, tags: parsedTags },
      { onSuccess: () => setEditingTask(null) }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const sortedTasks = [...tasks].sort((a, b) => (a.dueDate || "").localeCompare(b.dueDate || ""));

  const grouped = sortedTasks.reduce<Record<string, typeof tasks>>((acc, task) => {
    const key = task.dueDate || "No Due Date";
    if (!acc[key]) acc[key] = [];
    acc[key].push(task);
    return acc;
  }, {});

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Schedule</h1>
        <p className="mt-1 text-sm text-muted-foreground">Task timeline by due date</p>
      </div>

      <div className="space-y-6">
        {Object.entries(grouped).map(([date, dateTasks], gi) => (
          <motion.div
            key={date}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: gi * 0.1 }}
          >
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="h-4 w-4 text-primary" />
              <h3 className="text-sm font-semibold text-foreground">{date}</h3>
              <span className="text-[10px] text-muted-foreground">({dateTasks.length} tasks)</span>
            </div>
            <div className="ml-2 border-l-2 border-border pl-4 space-y-3">
              {dateTasks.map((task) => (
                <div
                  key={task.id}
                  className="group flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-all hover:shadow-sm hover:border-primary/20"
                >
                  <div className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${categoryDot[task.category]}`} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{task.title}</p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-[10px] font-mono uppercase text-muted-foreground">{task.category}</span>
                      <span className="text-[10px] text-muted-foreground">•</span>
                      <span className="text-[10px] text-muted-foreground capitalize">{task.status}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${task.priority === "urgent" || task.priority === "high" ? "bg-destructive/10 text-destructive" : "bg-secondary text-muted-foreground"}`}>
                      {task.priority}
                    </span>
                    {isAdmin && (
                      <>
                        <button
                          onClick={() => setEditingTask(task)}
                          className="ml-1 flex h-6 w-6 items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground hover:bg-secondary"
                        >
                          <Pencil className="h-3 w-3" />
                        </button>
                        <button
                          onClick={() => setDeletingTask(task)}
                          className="flex h-6 w-6 items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        ))}

        {tasks.length === 0 && (
          <div className="flex items-center justify-center py-16 text-muted-foreground text-sm border border-dashed border-border rounded-xl">
            No tasks scheduled.
          </div>
        )}
      </div>

      <TaskFormDialog
        open={!!editingTask}
        onOpenChange={(v) => !v && setEditingTask(null)}
        onSubmit={handleEditSubmit}
        task={editingTask}
        isLoading={updateTask.isPending}
      />

      <AlertDialog open={!!deletingTask} onOpenChange={(v) => !v && setDeletingTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Delete "{deletingTask?.title}"? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { deleteTask.mutate(deletingTask!.id); setDeletingTask(null); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
