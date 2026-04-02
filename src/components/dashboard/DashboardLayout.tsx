import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { Bot, LogOut } from "lucide-react";
import { useState } from "react";
import { AIChatPanel } from "./AIChatPanel";
import { ThemeToggle } from "@/components/ThemeToggle";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { role, user, signOut } = useAuth();
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b border-border px-3 md:px-4 bg-card/95 backdrop-blur-lg sticky top-0 z-30">
            <div className="flex items-center gap-2 md:gap-3">
              <SidebarTrigger className="hidden md:flex" />
              <div className="flex items-center gap-2">
                <div className="flex h-7 w-7 md:hidden items-center justify-center rounded-lg bg-primary">
                  <span className="text-xs font-bold text-primary-foreground">TF</span>
                </div>
                <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider hidden sm:inline">
                  {role === "admin" ? "Admin Panel" : "Client Portal"}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 md:gap-2">
              <ThemeToggle />
              <span className="hidden lg:inline text-xs text-muted-foreground truncate max-w-[150px]">
                {user?.email}
              </span>
              <button
                onClick={() => setAiOpen(!aiOpen)}
                className="flex items-center gap-1.5 rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-medium text-primary transition-all hover:bg-primary/20"
              >
                <Bot className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">AI</span>
              </button>
              <button
                onClick={signOut}
                className="flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </header>
          <main className="flex-1 p-3 md:p-6 overflow-auto pb-20 md:pb-6">
            {children}
          </main>
        </div>
      </div>
      <MobileBottomNav />
      <AIChatPanel open={aiOpen} onClose={() => setAiOpen(false)} />
    </SidebarProvider>
  );
}
