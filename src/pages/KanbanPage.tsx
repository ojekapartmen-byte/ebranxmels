import { useState, useMemo } from "react";
import { KanbanColumn } from "@/components/dashboard/KanbanColumn";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { TaskDetailDialog } from "@/components/dashboard/TaskDetailDialog";
import { useTasks } from "@/hooks/useTasks";
import { useCreateTask, useUpdateTask, useUpdateTaskStatus, useDeleteTask } from "@/hooks/useTaskMutations";
import { Task, TaskStatus } from "@/types/dashboard";
import { useAuth } from "@/contexts/AuthContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { Plus } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import {
  DndContext,
  DragOverlay,
  closestCorners,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  type DragOverEvent,
} from "@dnd-kit/core";
import { TaskCard } from "@/components/dashboard/TaskCard";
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

const statusLabels: Record<TaskStatus, string> = {
  todo: "To Do",
  "in-progress": "Progress",
  review: "Review",
  done: "Done",
};

const statusDots: Record<TaskStatus, string> = {
  todo: "bg-status-todo",
  "in-progress": "bg-status-progress",
  review: "bg-status-review",
  done: "bg-status-done",
};

export default function KanbanPage() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const isMobile = useIsMobile();
  const { data: tasks = [], isLoading } = useTasks();

  const createTask = useCreateTask();
  const updateTaskStatus = useUpdateTaskStatus();
  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [viewingTask, setViewingTask] = useState<Task | null>(null);
  const [activeTab, setActiveTab] = useState<TaskStatus>("todo");
  const [activeId, setActiveId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } })
  );

  const tasksByStatus = useMemo(() => {
    const map: Record<TaskStatus, Task[]> = {
      todo: [], "in-progress": [], review: [], done: [],
    };
    tasks.forEach((t) => map[t.status]?.push(t));
    return map;
  }, [tasks]);

  const activeTask = activeId ? tasks.find((t) => t.id === activeId) : null;

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);
    if (!over) return;

    const taskId = active.id as string;
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    // Determine target status - over.id could be a status (column) or a task id
    let targetStatus: TaskStatus | undefined;
    if (statuses.includes(over.id as TaskStatus)) {
      targetStatus = over.id as TaskStatus;
    } else {
      const overTask = tasks.find((t) => t.id === over.id);
      if (overTask) targetStatus = overTask.status;
    }

    if (targetStatus && targetStatus !== task.status) {
      updateTaskStatus.mutate({ id: taskId, status: targetStatus });
    }
  };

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
    const parsedTags = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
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
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl md:text-2xl font-bold text-foreground">Kanban Board</h1>
          <p className="mt-0.5 text-xs md:text-sm text-muted-foreground">Drag tasks between stages</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleOpenCreate}
            className="flex items-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90 press-scale touch-target"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Task
          </button>
        )}
      </div>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCorners}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
      >
        {/* Mobile: Tab switcher */}
        {isMobile ? (
          <div className="space-y-3">
            {/* Status tabs */}
            <div className="flex gap-1.5 rounded-xl bg-surface-2 p-1.5">
              {statuses.map((status) => (
                <button
                  key={status}
                  onClick={() => setActiveTab(status)}
                  className={`relative flex-1 flex items-center justify-center gap-1.5 rounded-lg py-2.5 text-[11px] font-semibold transition-all touch-target ${
                    activeTab === status
                      ? "bg-card text-foreground shadow-sm"
                      : "text-muted-foreground"
                  }`}
                >
                  <div className={`h-2 w-2 rounded-full ${statusDots[status]}`} />
                  <span>{statusLabels[status]}</span>
                  {tasksByStatus[status].length > 0 && (
                    <span className={`ml-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full text-[9px] font-bold ${
                      activeTab === status
                        ? "bg-primary text-primary-foreground"
                        : "bg-secondary text-muted-foreground"
                    }`}>
                      {tasksByStatus[status].length}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Active column */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.2 }}
              >
                <KanbanColumn
                  status={activeTab}
                  tasks={tasksByStatus[activeTab]}
                  onEditTask={handleEdit}
                  onDeleteTask={handleDelete}
                  onViewTask={setViewingTask}
                  canEdit={isAdmin}
                />
              </motion.div>
            </AnimatePresence>
          </div>
        ) : (
          /* Desktop: Side-by-side columns */
          <div className="grid grid-cols-4 gap-4">
            {statuses.map((status) => (
              <KanbanColumn
                key={status}
                status={status}
                tasks={tasksByStatus[status]}
                onEditTask={handleEdit}
                onDeleteTask={handleDelete}
                onViewTask={setViewingTask}
                canEdit={isAdmin}
              />
            ))}
          </div>
        )}

        <DragOverlay>
          {activeTask && (
            <div className="rotate-2 shadow-2xl opacity-90">
              <TaskCard task={activeTask} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      {/* Dialogs */}
      <TaskFormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        onSubmit={handleSubmit}
        task={editingTask}
        isLoading={createTask.isPending || updateTask.isPending}
      />

      <TaskDetailDialog
        task={viewingTask}
        open={!!viewingTask}
        onOpenChange={(v) => !v && setViewingTask(null)}
      />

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
