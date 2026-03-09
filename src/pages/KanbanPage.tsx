import { useState } from "react";
import { KanbanColumn } from "@/components/dashboard/KanbanColumn";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { TaskDetailDialog } from "@/components/dashboard/TaskDetailDialog";
import { useTasks } from "@/hooks/useTasks";
import { useCreateTask, useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { Task, TaskStatus } from "@/types/dashboard";
import { useAuth } from "@/contexts/AuthContext";
import { Plus } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const statuses: TaskStatus[] = ["todo", "in-progress", "review", "done"];

export default function KanbanPage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const { data: tasks = [], isLoading } = useTasks();

  const createTask = useCreateTask();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);

  const handleOpenCreate = () => {
    setEditingTask(null);
    setDialogOpen(true);
  };

  const handleEdit = (task: Task) => {
    setEditingTask(task);
    setDialogOpen(true);
  };

  const handleDelete = (task: Task) => {
    setDeletingTask(task);
  };

  const confirmDelete = () => {
    if (deletingTask) {
      deleteTask.mutate(deletingTask.id);
      setDeletingTask(null);
    }
  };

  const handleSubmit = (values: TaskFormValues) => {
    const parsedTags = values.tags
      .split(",")
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title: values.title,
      description: values.description,
      category: values.category,
      status: values.status,
      priority: values.priority,
      assignee: values.assignee,
      dueDate: values.dueDate,
      tags: parsedTags,
      linkUrl: values.linkUrl || undefined,
      coverImageUrl: values.coverImageUrl || undefined,
      attachments: values.attachments || [],
    };

    if (editingTask) {
      updateTask.mutate({ id: editingTask.id, ...payload }, {
        onSuccess: () => setDialogOpen(false),
      });
    } else {
      createTask.mutate(payload, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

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
          <p className="mt-1 text-sm text-muted-foreground">Manage tasks across stages</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
          >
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
            onEditTask={handleEdit}
            onDeleteTask={handleDelete}
            onViewTask={setViewingTask}
            canEdit={isAdmin}
          />
        ))}
      </div>

      {/* Add/Edit Dialog */}
      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        task={editingTask}
        isLoading={createTask.isPending || updateTask.isPending}
      />

      {/* Task Detail / Comments */}
      <TaskDetailDialog
        task={viewingTask}
        open={!!viewingTask}
        onOpenChange={(v) => !v && setViewingTask(null)}
      />

      {/* Delete Confirmation */}
      <AlertDialog open={!!deletingTask} onOpenChange={(v) => !v && setDeletingTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingTask?.title}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDelete}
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
