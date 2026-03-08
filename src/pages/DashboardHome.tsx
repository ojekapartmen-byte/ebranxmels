import { StatCard } from "@/components/dashboard/StatCard";
import { TaskCard } from "@/components/dashboard/TaskCard";
import { useAuth } from "@/contexts/AuthContext";
import { useTasks } from "@/hooks/useTasks";
import { useReports } from "@/hooks/useReports";
import { CheckCircle2, Clock, AlertTriangle, ListTodo, Palette, Code2, Shield, Search } from "lucide-react";
import { motion } from "framer-motion";

export default function DashboardHome() {
  const { role } = useRole();
  const { data: tasks = [], isLoading: tasksLoading } = useTasks();
  const { data: reports = [], isLoading: reportsLoading } = useReports();

  const recentTasks = tasks.slice(0, 4);
  const completedCount = tasks.filter((t) => t.status === "done").length;
  const inProgressCount = tasks.filter((t) => t.status === "in-progress").length;

  const categories = [
    { name: "Web Design", icon: Palette, count: tasks.filter((t) => t.category === "design").length, colorClass: "bg-category-design/10 category-design" },
    { name: "Development", icon: Code2, count: tasks.filter((t) => t.category === "development").length, colorClass: "bg-category-dev/10 category-dev" },
    { name: "Security", icon: Shield, count: tasks.filter((t) => t.category === "security").length, colorClass: "bg-category-security/10 category-security" },
    { name: "SEO", icon: Search, count: tasks.filter((t) => t.category === "seo").length, colorClass: "bg-category-seo/10 category-seo" },
  ];

  if (tasksLoading || reportsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">
          {role === "admin" ? "Dashboard Overview" : "Project Status"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {role === "admin" ? "Manage tasks, reports, and team workflow" : "View your project progress and reports"}
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Total Tasks" value={tasks.length} subtitle="Across all categories" icon={ListTodo} color="bg-primary/10 text-primary" delay={0} />
        <StatCard title="Completed" value={completedCount} subtitle={`${tasks.length ? Math.round((completedCount / tasks.length) * 100) : 0}% done`} icon={CheckCircle2} color="bg-category-seo/10 text-category-seo" delay={0.1} />
        <StatCard title="In Progress" value={inProgressCount} subtitle="Active tasks" icon={Clock} color="bg-category-dev/10 text-category-dev" delay={0.2} />
        <StatCard title="Reports" value={reports.length} subtitle={`${reports.filter((r) => r.status === "published").length} published`} icon={AlertTriangle} color="bg-category-security/10 text-category-security" delay={0.3} />
      </div>

      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Categories</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {categories.map((cat, i) => (
            <motion.div
              key={cat.name}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.2 + i * 0.05 }}
              className="flex items-center gap-3 rounded-xl border border-border bg-card p-4 transition-all hover:shadow-md hover:border-primary/20 cursor-pointer"
            >
              <div className={`flex h-9 w-9 items-center justify-center rounded-lg ${cat.colorClass}`}>
                <cat.icon className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-foreground">{cat.name}</p>
                <p className="text-xs text-muted-foreground">{cat.count} tasks</p>
              </div>
            </motion.div>
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-sm font-semibold text-foreground mb-3">Recent Tasks</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {recentTasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </div>
      </div>

      {role === "client" && (
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-6 text-center"
        >
          <h3 className="text-sm font-semibold text-foreground">Need something done?</h3>
          <p className="mt-1 text-xs text-muted-foreground">Submit a new task request for the team</p>
          <button className="mt-3 rounded-lg bg-primary px-4 py-2 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90">
            Request New Task
          </button>
        </motion.div>
      )}
    </div>
  );
}
