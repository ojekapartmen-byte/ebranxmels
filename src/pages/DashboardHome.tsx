import { useState } from "react";
import { StatCard } from "@/components/dashboard/StatCard";
import { TaskCard } from "@/components/dashboard/TaskCard";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { useAuth } from "@/contexts/AuthContext";
import { useTasks } from "@/hooks/useTasks";
import { useReports } from "@/hooks/useReports";
import { useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { Task } from "@/types/dashboard";
import { CheckCircle2, Clock, AlertTriangle, ListTodo, Palette, Code2, Shield, Search, ChevronRight } from "lucide-react";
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
  const completedCount = tasks.filter((t) => t.status === "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in-progress").length;

  const categories = [
    { name: "Design", icon: Palette, count: tasks.filter((t) => t.category === "design").length, colorClass: "bg-category-design/10 category-design", path: "/category/design" },
    { name: "Dev", icon: Code2, count: tasks.filter((t) => t.category === "development").length, colorClass: "bg-category-dev/10 category-dev", path: "/category/development" },
    { name: "Security", icon: Shield, count: tasks.filter((t) => t.category === "security").length, colorClass: "bg-category-security/10 category-security", path: "/category/security" },
    { name: "SEO", icon: Search, count: tasks.filter((t) => t.category === "seo").length, colorClass: "bg-category-seo/10 category-seo", path: "/category/seo" },
  ];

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

      {/* Stat cards - horizontal scroll on mobile */}
      <div className="flex gap-3 overflow-x-auto pb-1 -mx-4 px-4 md:mx-0 md:px-0 md:grid md:grid-cols-4 hide-scrollbar">
        {[
          { title: "Tasks", value: tasks.length, sub: "total", icon: ListTodo, color: "bg-primary/10 text-primary" },
          { title: "Done", value: completedCount, sub: `${tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0}%`, icon: CheckCircle2, color: "bg-category-seo/10 text-category-seo" },
          { title: "Active", value: inProgressCount, sub: "in progress", icon: Clock, color: "bg-category-dev/10 text-category-dev" },
          { title: "Reports", value: reports.length, sub: `${reports.filter((r) => r.status === "published").length} published`, icon: AlertTriangle, color: "bg-category-security/10 text-category-security" },
        ].map((stat, i) => (
          <motion.div
            key={stat.title}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.05 }}
            className="min-w-[140px] md:min-w-0 flex-shrink-0 md:flex-shrink"
          >
            <StatCard
              title={stat.title}
              value={stat.value}
              subtitle={stat.sub}
              icon={stat.icon}
              color={stat.color}
              delay={0}
            />
          </motion.div>
        ))}
      </div>

      {/* Categories - grid of rounded cards */}
      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Categories</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.15 + i * 0.04 }}
            >
              <Link
                to={cat.path}
                className="flex items-center gap-3 rounded-2xl border border-border bg-card p-3.5 transition-all hover:shadow-md hover:border-primary/20 press-scale"
              >
                <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cat.colorClass}`}>
                  <cat.icon className="h-4.5 w-4.5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                  <p className="text-xs text-muted-foreground">{cat.count} tasks</p>
                </div>
                <ChevronRight className="h-4 w-4 text-muted-foreground/50" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>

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
