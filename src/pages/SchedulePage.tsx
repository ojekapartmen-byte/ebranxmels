import { useMemo, useState } from "react";
import { useTasks } from "@/hooks/useTasks";
import { useUpdateTask, useDeleteTask } from "@/hooks/useTaskMutations";
import { useAuth } from "@/contexts/AuthContext";
import { Task } from "@/types/dashboard";
import { TaskFormDialog, TaskFormValues } from "@/components/dashboard/TaskFormDialog";
import { motion } from "framer-motion";
import { ChevronLeft, ChevronRight, Calendar, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { addDays, addWeeks, format, isBefore, isSameDay, isToday, parseISO, startOfDay, startOfWeek } from "date-fns";

const categoryAccent: Record<string, string> = {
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
  const [selectedDate, setSelectedDate] = useState<Date>(() => new Date());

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

  const selectedKey = useMemo(() => format(selectedDate, "yyyy-MM-dd"), [selectedDate]);
  const today = useMemo(() => startOfDay(new Date()), []);
  const weekStart = useMemo(() => startOfWeek(selectedDate, { weekStartsOn: 0 }), [selectedDate]);
  const weekDays = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const tasksForSelectedDay = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate === selectedKey)
        .sort((a, b) => a.title.localeCompare(b.title)),
    [tasks, selectedKey]
  );

  const noDueDateTasks = useMemo(
    () => tasks.filter((t) => !t.dueDate).sort((a, b) => a.title.localeCompare(b.title)),
    [tasks]
  );

  const upcomingTask = useMemo(() => {
    const dated = tasks
      .filter((t) => !!t.dueDate)
      .map((t) => ({ task: t, date: parseISO(t.dueDate) }))
      .filter((x) => !Number.isNaN(x.date.getTime()));

    if (dated.length === 0) return null;

    const future = dated.filter((x) => !isBefore(x.date, today));
    const pool = future.length > 0 ? future : dated;
    pool.sort((a, b) => a.date.getTime() - b.date.getTime());
    return pool[0]?.task ?? null;
  }, [tasks, today]);

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Schedule</h1>
          <p className="mt-1 text-sm text-muted-foreground">Plan tasks by day</p>
        </div>
        {!isToday(selectedDate) && (
          <button
            onClick={() => setSelectedDate(new Date())}
            className="h-9 rounded-lg border border-border bg-card px-3 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
          >
            Today
          </button>
        )}
      </div>

      <div className="rounded-3xl border border-border bg-gradient-to-b from-primary/10 via-background to-background p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <button
            onClick={() => setSelectedDate((d) => addWeeks(d, -1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card/80 text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
            aria-label="Previous week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <div className="text-sm font-semibold text-foreground">{format(selectedDate, "MMMM yyyy")}</div>
          <button
            onClick={() => setSelectedDate((d) => addWeeks(d, 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-border bg-card/80 text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
            aria-label="Next week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-2">
          {weekDays.map((day) => {
            const selected = isSameDay(day, selectedDate);
            const todayDay = isToday(day);
            return (
              <button
                key={day.toISOString()}
                onClick={() => setSelectedDate(day)}
                className={[
                  "group flex flex-col items-center rounded-2xl px-1.5 py-2 transition-colors",
                  selected ? "bg-card shadow-sm" : "hover:bg-card/70",
                ].join(" ")}
                aria-selected={selected}
              >
                <span className={["text-[10px] font-semibold uppercase", selected ? "text-primary" : "text-muted-foreground"].join(" ")}>
                  {format(day, "EEEEE")}
                </span>
                <span
                  className={[
                    "mt-2 flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold transition-colors",
                    selected ? "bg-primary text-primary-foreground" : "bg-card/60 text-foreground group-hover:bg-card",
                  ].join(" ")}
                >
                  {format(day, "d")}
                </span>
                {todayDay && <span className="mt-2 h-1 w-1 rounded-full bg-primary" />}
              </button>
            );
          })}
        </div>

        {upcomingTask && (
          <button
            className="mt-4 w-full rounded-2xl border border-border bg-card/80 p-4 text-left transition-colors hover:bg-card"
            onClick={() => isAdmin && setEditingTask(upcomingTask)}
            disabled={!isAdmin}
          >
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Calendar className="h-4 w-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-foreground truncate">
                  Upcoming: {upcomingTask.title}
                </div>
                <div className="mt-1 text-xs text-muted-foreground">
                  Due {upcomingTask.dueDate} • {upcomingTask.category} • {upcomingTask.priority}
                </div>
              </div>
              <div className={["mt-1 h-3 w-3 rounded-full", categoryAccent[upcomingTask.category]].join(" ")} />
            </div>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="text-sm font-semibold text-foreground">{format(selectedDate, "EEE, MMMM d")}</div>
          <div className="mt-1 text-xs text-muted-foreground">
            {tasksForSelectedDay.length} task{tasksForSelectedDay.length === 1 ? "" : "s"} due
          </div>
        </div>
      </div>

      <motion.div
        key={selectedKey}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="space-y-3"
      >
        {tasksForSelectedDay.map((task) => (
          <div
            key={task.id}
            className={[
              "group flex items-center gap-3 rounded-2xl border border-border bg-card p-3 transition-all hover:shadow-sm hover:border-primary/20",
              isAdmin ? "cursor-pointer" : "",
            ].join(" ")}
            onClick={() => isAdmin && setEditingTask(task)}
          >
            <div className={["h-10 w-1.5 rounded-full", categoryAccent[task.category]].join(" ")} />
            <Checkbox checked={task.status === "done"} disabled />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground truncate">{task.title}</div>
              <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                <span className="font-mono uppercase">{task.category}</span>
                <span>•</span>
                <span className="capitalize">{task.status}</span>
                <span>•</span>
                <span className={task.priority === "urgent" || task.priority === "high" ? "text-destructive" : ""}>
                  {task.priority}
                </span>
              </div>
            </div>
            {isAdmin && (
              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setEditingTask(task)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg opacity-0 transition-opacity text-muted-foreground hover:text-foreground hover:bg-secondary group-hover:opacity-100"
                  aria-label="Edit task"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => setDeletingTask(task)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg opacity-0 transition-opacity text-destructive hover:bg-destructive/10 group-hover:opacity-100"
                  aria-label="Delete task"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        ))}

        {tasksForSelectedDay.length === 0 && (
          <div className="flex items-center justify-center py-10 text-muted-foreground text-sm border border-dashed border-border rounded-2xl bg-card/40">
            No tasks due on this day.
          </div>
        )}

        {noDueDateTasks.length > 0 && (
          <div className="pt-2">
            <div className="mb-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              No Due Date
            </div>
            <div className="space-y-2">
              {noDueDateTasks.slice(0, 3).map((task) => (
                <div
                  key={task.id}
                  className="group flex items-center gap-3 rounded-2xl border border-border bg-card/60 p-3 transition-colors hover:bg-card"
                  onClick={() => isAdmin && setEditingTask(task)}
                >
                  <div className={["h-10 w-1.5 rounded-full", categoryAccent[task.category]].join(" ")} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-foreground truncate">{task.title}</div>
                    <div className="mt-1 text-[10px] text-muted-foreground font-mono uppercase">{task.category}</div>
                  </div>
                  {isAdmin && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setDeletingTask(task);
                      }}
                      className="flex h-8 w-8 items-center justify-center rounded-lg opacity-0 transition-opacity text-destructive hover:bg-destructive/10 group-hover:opacity-100"
                      aria-label="Delete task"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))}
              {noDueDateTasks.length > 3 && (
                <div className="text-xs text-muted-foreground">
                  +{noDueDateTasks.length - 3} more
                </div>
              )}
            </div>
          </div>
        )}
      </motion.div>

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
