import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { AuthProvider } from "@/contexts/AuthContext";
import { RoleProvider } from "@/contexts/RoleContext";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import Index from "./pages/Index";
import KanbanPage from "./pages/KanbanPage";
import ReportsPage from "./pages/ReportsPage";
import ReportCreatorPage from "./pages/ReportCreatorPage";
import SchedulePage from "./pages/SchedulePage";
import CategoryPage from "./pages/CategoryPage";
import LoginPage from "./pages/LoginPage";
import SignupPage from "./pages/SignupPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";
import NotFound from "./pages/NotFound";
import SettingsPage from "./pages/SettingsPage";
import WebAnalyticsPage from "./pages/WebAnalyticsPage";
import LibraryPage from "./pages/LibraryPage";
import { usePushNotifications } from "./hooks/usePushNotifications";

const queryClient = new QueryClient();

const App = () => {
  usePushNotifications();

  return (
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <RoleProvider>
                <Routes>
                  <Route path="/login" element={<LoginPage />} />
                  <Route path="/signup" element={<SignupPage />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/reset-password" element={<ResetPasswordPage />} />
                  <Route
                    path="/*"
                    element={
                      <ProtectedRoute>
                        <DashboardLayout>
                          <Routes>
                            <Route path="/" element={<Index />} />
                            <Route path="/kanban" element={<KanbanPage />} />
                            <Route path="/reports" element={<ReportsPage />} />
                            <Route path="/reports/create" element={<ReportCreatorPage />} />
                            <Route path="/reports/edit/:id" element={<ReportCreatorPage />} />
                            <Route path="/schedule" element={<SchedulePage />} />
                            <Route path="/category/:category" element={<CategoryPage />} />
                            <Route path="/settings" element={<SettingsPage />} />
                            <Route path="/analytics" element={<WebAnalyticsPage />} />
                            <Route path="/library" element={<LibraryPage />} />
                            <Route path="*" element={<NotFound />} />
                          </Routes>
                        </DashboardLayout>
                      </ProtectedRoute>
                    }
                  />
                </Routes>
              </RoleProvider>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
};

export default App;
