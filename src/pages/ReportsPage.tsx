import { useReports } from "@/hooks/useReports";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { FileText, Download, Eye, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";

const categoryBadge: Record<string, string> = {
  design: "bg-category-design/10 category-design",
  development: "bg-category-dev/10 category-dev",
  security: "bg-category-security/10 category-security",
  seo: "bg-category-seo/10 category-seo",
};

export default function ReportsPage() {
  const { data: reports = [], isLoading } = useReports();
  const { role } = useAuth();
  const navigate = useNavigate();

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
          <h1 className="text-2xl font-bold text-foreground">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">View and generate project reports</p>
        </div>
        {role === "admin" && (
          <Button onClick={() => navigate("/reports/create")}>
            <Plus className="h-4 w-4 mr-1" /> Create Report
          </Button>
        )}
      </div>

      <div className="grid gap-4">
        {reports.map((report, i) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-card p-5 transition-all hover:shadow-md hover:border-primary/20"
          >
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-secondary">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-semibold text-foreground">{report.title}</h3>
                <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${categoryBadge[report.category]}`}>
                  {report.category}
                </span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${report.status === "published" ? "bg-category-seo/10 text-category-seo" : "bg-secondary text-muted-foreground"}`}>
                  {report.status}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{report.summary}</p>
              <p className="mt-1 text-[10px] font-mono text-muted-foreground">{report.createdAt}</p>
            </div>
            <div className="flex gap-2 shrink-0">
              <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <Download className="h-3.5 w-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
