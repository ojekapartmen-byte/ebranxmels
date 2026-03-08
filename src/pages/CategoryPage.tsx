import { useParams } from "react-router-dom";
import { useTasks } from "@/hooks/useTasks";
import { useReports } from "@/hooks/useReports";
import { TaskCard } from "@/components/dashboard/TaskCard";
import { TaskCategory } from "@/types/dashboard";
import { Palette, Code2, Shield, Search, FileText } from "lucide-react";
import { motion } from "framer-motion";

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

  const tasks = allTasks.filter((t) => t.category === (category as TaskCategory));
  const reports = allReports.filter((r) => r.category === (category as TaskCategory));
  const Icon = meta.icon;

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

      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Tasks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
          {tasks.length === 0 && <p className="text-sm text-muted-foreground col-span-2">No tasks in this category.</p>}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Reports</h2>
        <div className="grid gap-3">
          {reports.map((report) => (
            <div key={report.id} className="flex items-center gap-3 rounded-xl border border-border bg-card p-4">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{report.title}</p>
                <p className="text-xs text-muted-foreground">{report.summary}</p>
              </div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${report.status === "published" ? "bg-category-seo/10 text-category-seo" : "bg-secondary text-muted-foreground"}`}>
                {report.status}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
