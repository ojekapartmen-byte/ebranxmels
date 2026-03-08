export type UserRole = "admin" | "client";

export type TaskCategory = "design" | "development" | "security" | "seo";

export type TaskStatus = "todo" | "in-progress" | "review" | "done";

export type TaskPriority = "low" | "medium" | "high" | "urgent";

export interface Task {
  id: string;
  title: string;
  description: string;
  category: TaskCategory;
  status: TaskStatus;
  priority: TaskPriority;
  assignee: string;
  dueDate: string;
  createdAt: string;
  tags: string[];
}

export interface Report {
  id: string;
  title: string;
  category: TaskCategory;
  createdAt: string;
  summary: string;
  status: "draft" | "published";
}

export interface DashboardStats {
  totalTasks: number;
  completed: number;
  inProgress: number;
  overdue: number;
}
