import { useState } from "react";
import { useParams } from "react-router-dom";
import { useTasks } from "@/hooks/useTasks";
import { useReports } from "@/hooks/useReports";
import { useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { useUpdateReport, useDeleteReport } from "@/hooks/useReportMutations";
import { useAuth } from "@/contexts/AuthContext";
import { TaskCard } from "@/components/dashboard/TaskCard";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { ReportEditDialog, ReportFormValues } from "@/components/reports/ReportEditDialog";
import { Task, TaskCategory, Report } from "@/types/dashboard";
import { Palette, Code2, Shield, Search, FileText, Pencil, Trash2 } from "lucide-react";
import { motion } from "framer-motion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

const categoryMeta: Record<string, { label: string; icon: typeof Palette; colorClass: string }> = {
  design: { label: "Web Design", icon: Palette, colorClass: "bg-category-design/10 category-design" },
  development: { label: "Development", icon: Code2, colorClass: "bg-category-dev/10 category-dev" },
  security: { label: "Security", icon: Shield, colorClass: "bg-category-security/10 category-security" },
  seo: { label: "SEO", icon: Search, colorClass: "bg-category-seo/10 category-seo" },
};

export default function CategoryPage() {
  const { category } = useParams<{ category: string }>();
  const meta = categoryMeta[category || ""] || categoryMeta.design;
  const { data: allTasks = [], isLoading: tasksLoading } = useTasks();
  const { data: allReports = [], isLoading: reportsLoading } = useReports();
  const { role } = useAuth();
  const isAdmin = role === "admin";

  const updateTask = useUpdateTask();
  const deleteTask = useDeleteTask();
  const updateReport = useUpdateReport();
  const deleteReport = useDeleteReport();

  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deletingTask, setDeletingTask] = useState<Task | null>(null);
  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [deletingReport, setDeletingReport] = useState<Report | null>(null);

  const tasks = allTasks.filter((t) => t.category === (category as TaskCategory));
  const reports = allReports.filter((r) => r.category === (category as TaskCategory));
  const Icon = meta.icon;

  const handleTaskEditSubmit = (values: TaskFormValues) => {
    if (!editingTask) return;
    const parsedTags = values.tags.split(",").map((t) => t.trim()).filter(Boolean);
    updateTask.mutate({ id: editingTask.id, ...values, tags: parsedTags }, {
      onSuccess: () => setEditingTask(null),
    });
  };

  const handleReportEditSubmit = (values: ReportFormValues) => {
    if (!editingReport) return;
    updateReport.mutate({ id: editingReport.id, ...values }, {
      onSuccess: () => setEditingReport(null),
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
    <div className="space-y-6">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${meta.colorClass}`}>
          <Icon className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{meta.label}</h1>
          <p className="text-sm text-muted-foreground">{tasks.length} tasks · {reports.length} reports</p>
        </div>
      </motion.div>

      {/* Tasks */}
      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Tasks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tasks.map((task) => (
            <TaskCard
              key={task.id}
              task={task}
              onEdit={setEditingTask}
              onDelete={setDeletingTask}
              canEdit={isAdmin}
            />
          ))}
          {tasks.length === 0 && (
            <p className="text-sm text-muted-foreground col-span-2">No tasks in this category.</p>
          )}
        </div>
      </div>

      {/* Reports */}
      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Reports</h2>
        <div className="grid gap-3">
          {reports.map((report) => (
            <div key={report.id} className="group flex items-center gap-3 rounded-xl border border-border bg-card p-4 hover:shadow-sm hover:border-primary/20 transition-all">
              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground">{report.title}</p>
                <p className="text-xs text-muted-foreground">{report.summary}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${report.status === "published" ? "bg-category-seo/10 text-category-seo" : "bg-secondary text-muted-foreground"}`}>
                  {report.status}
                </span>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => setEditingReport(report)}
                      className="flex h-6 w-6 items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity text-muted-foreground hover:text-foreground hover:bg-secondary"
                    >
                      <Pencil className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => setDeletingReport(report)}
                      className="flex h-6 w-6 items-center justify-center rounded opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
          {reports.length === 0 && (
            <p className="text-sm text-muted-foreground">No reports in this category.</p>
          )}
        </div>
      </div>

      {/* Task Edit/Delete */}
      <TaskFormDialog
        open={!!editingTask}
        onOpenChange={(v) => !v && setEditingTask(null)}
        onSubmit={handleTaskEditSubmit}
        task={editingTask}
        isLoading={updateTask.isPending}
      />
      <AlertDialog open={!!deletingTask} onOpenChange={(v) => !v && setDeletingTask(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Task</AlertDialogTitle>
            <AlertDialogDescription>Delete "{deletingTask?.title}"? This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { deleteTask.mutate(deletingTask!.id); setDeletingTask(null); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Report Edit/Delete */}
      {editingReport && (
        <ReportEditDialog
          open={!!editingReport}
          onOpenChange={(v) => !v && setEditingReport(null)}
          onSubmit={handleReportEditSubmit}
          report={editingReport}
          isLoading={updateReport.isPending}
        />
      )}
      <AlertDialog open={!!deletingReport} onOpenChange={(v) => !v && setDeletingReport(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>Delete "{deletingReport?.title}"? This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => { deleteReport.mutate(deletingReport!.id); setDeletingReport(null); }}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
