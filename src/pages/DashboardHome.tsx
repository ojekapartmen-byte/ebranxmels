import { useState } from "react";

import { TaskCard } from "@/components/dashboard/TaskCard";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useTasks } from "@/hooks/useTasks";
import { useReports } from "@/hooks/useReports";
import { useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { Task } from "@/types/dashboard";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

export default function DashboardHome() {
  const { role } = useAuth();
  const isAdmin = role === "admin";
  const { data: tasks = [], isLoading: tasksLoading } = useTasks();
  const { data: reports = [], isLoading: reportsLoading } = useReports();

  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);

  const recentTasks = tasks.slice(0, 4);


  const handleEditSubmit = (values: TaskFormValues) => {
    if (!editingTask) return;
    const parsedTags = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
    updateTask.mutate({ id: editingTask.id, ...values, tags: parsedTags }, {
      onSuccess: () => setEditingTask(null),
    });
  };

  if (tasksLoading || reportsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-2xl mx-auto md:max-w-none">
      {/* Greeting */}
      <motion.div
        initial={{ y: -10, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        <h1 className="text-xl md:text-2xl font-bold text-foreground">
          {isAdmin ? "Dashboard" : "My Projects"}
        </h1>
        <p className="mt-0.5 text-sm text-muted-foreground">
          {isAdmin ? "Overview & quick actions" : "Your project progress"}
        </p>
      </motion.div>



      {/* Recent Tasks */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-semibold text-foreground">Recent Tasks</h2>
          <Link to="/kanban" className="text-xs font-medium text-primary hover:underline">
            View all
          </Link>
        </div>
        <div className="space-y-2.5 md:grid md:grid-cols-2 md:gap-3 md:space-y-0">
          {recentTasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditingTask}
              onDelete={setDeletingTask}
              canEdit={isAdmin}
            />
          ))}
          {recentTasks.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-2 py-8 text-center">No tasks yet.</p>
          )}
        </div>
      </div>

      {role === "client" && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-2xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center"
        >
          <h3 className="text-sm font-semibold text-foreground">Need something done?</h3>
          <p className="mt-1 text-xs text-muted-foreground">Submit a new task request for the team</p>
          <button className="mt-3 rounded-xl bg-primary px-5 py-2.5 text-xs font-semibold text-primary-foreground transition-all hover:bg-primary/90 active:scale-[0.98] shadow-lg shadow-primary/20">
            Request New Task
          </button>
        </motion.div>
      )}

      <TaskFormDialog
        open={!!editingTask}
        onOpenChange={(v) => !v && setEditingTask(null)}
        onSubmit={handleEditSubmit}
        task={editingTask}
        isLoading={updateTask.isPending}
      />

      <AlertDialog open={!!deletingTask} onOpenChange={(v) => !v && setDeletingTask(null)}>
        <AlertDialogContent className="rounded-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>
              Delete "{deletingTask?.title}"? This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { deleteTask.mutate(deletingTask!.id); setDeletingTask(null); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90 rounded-xl"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
