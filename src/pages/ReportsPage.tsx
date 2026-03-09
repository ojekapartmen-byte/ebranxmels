import { useState } from "react";
import { useReports } from "@/hooks/useReports";
import { useUpdateReport, useDeleteReport } from "@/hooks/useReportMutations";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "react-router-dom";
import { Report } from "@/types/dashboard";
import { ReportEditDialog, ReportFormValues } from "@/components/reports/ReportEditDialog";
import { FileText, Download, Eye, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";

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
  const isAdmin = role === "admin";

  const updateReport = useUpdateReport();
  const deleteReport = useDeleteReport();

  const [editingReport, setEditingReport] = useState<Report | null>(null);
  const [deletingReport, setDeletingReport] = useState<Report | null>(null);

  const handleEditSubmit = (values: ReportFormValues) => {
    if (!editingReport) return;
    updateReport.mutate({ id: editingReport.id, ...values }, {
      onSuccess: () => setEditingReport(null),
    });
  };

  const confirmDelete = () => {
    if (deletingReport) {
      deleteReport.mutate(deletingReport.id);
      setDeletingReport(null);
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Reports</h1>
          <p className="mt-1 text-sm text-muted-foreground">View and manage project reports</p>
        </div>
        {isAdmin && (
          <Button onClick={() => navigate("/reports/create")}>
            <Plus className="h-4 w-4 mr-1" /> Create Report
          </Button>
        )}
      </div>

      {reports.length === 0 && (
        <div className="flex flex-col items-center justify-center py-16 text-center border border-dashed border-border rounded-xl">
          <FileText className="h-10 w-10 text-muted-foreground mb-3" />
          <p className="text-sm text-muted-foreground">No reports yet.</p>
          {isAdmin && (
            <Button className="mt-3" onClick={() => navigate("/reports/create")}>
              <Plus className="h-4 w-4 mr-1" /> Create First Report
            </Button>
          )}
        </div>
      )}

      <div className="grid gap-4">
        {reports.map((report, i) => (
          <motion.div
            key={report.id}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="group flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-border bg-card p-5 transition-all hover:shadow-md hover:border-primary/20 cursor-pointer"
            onClick={() => navigate(`/reports/edit/${report.id}`)}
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
              <button
                onClick={(e) => { e.stopPropagation(); navigate(`/reports/edit/${report.id}`); }}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>
              <button className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground">
                <Download className="h-3.5 w-3.5" />
              </button>
              {isAdmin && (
                <>
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingReport(report); }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeletingReport(report); }}
                    className="flex h-8 w-8 items-center justify-center rounded-lg border border-border text-destructive transition-colors hover:bg-destructive/10"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </motion.div>
        ))}
      </div>

      {/* Edit Dialog */}
      {editingReport && (
        <ReportEditDialog
          open={!!editingReport}
          onOpenChange={(v) => !v && setEditingReport(null)}
          onSubmit={handleEditSubmit}
          report={editingReport}
          isLoading={updateReport.isPending}
        />
      )}

      {/* Delete Confirm */}
      <AlertDialog open={!!deletingReport} onOpenChange={(v) => !v && setDeletingReport(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Report</AlertDialogTitle>
            <AlertDialogDescription>
              Delete "{deletingReport?.title}"? This will also remove all its slides. This cannot be undone.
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
