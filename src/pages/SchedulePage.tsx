import { useTasks } from "@/hooks/useTasks";
import { motion } from "framer-motion";
import { Calendar } from "lucide-react";

const categoryDot: Record<string, string> = {
  design: "bg-category-design",
  development: "bg-category-dev",
  security: "bg-category-security",
  seo: "bg-category-seo",
};

export default function SchedulePage() {
  const { data: tasks = [], isLoading } = useTasks();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  const sortedTasks = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));

  const grouped = sortedTasks.reduce<Record<string, typeof tasks>>((acc, task) => {
    if (!acc[task.dueDate]) acc[task.dueDate] = [];
    acc[task.dueDate].push(task);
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
                  className="flex items-start gap-3 rounded-lg border border-border bg-card p-3 transition-all hover:shadow-sm hover:border-primary/20"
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
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${task.priority === "urgent" || task.priority === "high" ? "bg-destructive/10 text-destructive" : "bg-secondary text-muted-foreground"}`}>
                    {task.priority}
                  </span>
                </div>
              ))}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
