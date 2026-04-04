import { ReactNode } from "react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "./AppSidebar";
import { MobileBottomNav } from "./MobileBottomNav";
import { useAuth } from "@/contexts/AuthContext";
import { Bot, LogOut, Bell } from "lucide-react";
import { useState } from "react";
import { AIChatPanel } from "./AIChatPanel";
import { ThemeToggle } from "@/components/ThemeToggle";

export function DashboardLayout({ children }: { children: ReactNode }) {
  const { role, user, signOut } = useAuth();
  const [aiOpen, setAiOpen] = useState(false);

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          {/* Mobile header - app-style sticky bar */}
          <header className="h-14 md:h-14 flex items-center justify-between border-b border-border/50 px-4 md:px-5 glass-strong sticky top-0 z-30 safe-area-top">
            <div className="flex items-center gap-2.5">
              <SidebarTrigger className="hidden md:flex" />
              <div className="flex items-center gap-2.5 md:hidden">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary shadow-sm">
                  <span className="text-xs font-bold text-primary-foreground">TF</span>
                </div>
                <div>
                  <h1 className="text-sm font-bold text-foreground leading-tight">TaskFlow</h1>
                  <p className="text-[10px] text-muted-foreground leading-tight">
                    {role === "admin" ? "Admin" : "Client"}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono text-muted-foreground uppercase tracking-wider hidden md:inline">
                {role === "admin" ? "Admin Panel" : "Client Portal"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <ThemeToggle />
              <span className="hidden lg:inline text-xs text-muted-foreground truncate max-w-[150px]">
                {user?.email}
              </span>
              <button
                onClick={() => setAiOpen(!aiOpen)}
                className="flex items-center justify-center h-9 w-9 md:w-auto md:px-3 md:gap-1.5 rounded-xl bg-primary/10 text-primary text-xs font-medium transition-all hover:bg-primary/20 active:scale-95"
              >
                <Bot className="h-4 w-4" />
                <span className="hidden md:inline">AI</span>
              </button>
              <button
                onClick={signOut}
                className="flex items-center justify-center h-9 w-9 md:w-auto md:px-3 md:gap-1.5 rounded-xl border border-border text-muted-foreground text-xs font-medium transition-all hover:bg-secondary hover:text-foreground active:scale-95"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden md:inline">Sign Out</span>
              </button>
            </div>
          </header>
          <main className="flex-1 p-4 md:p-6 overflow-auto pb-24 md:pb-6 hide-scrollbar">
            {children}
          </main>
        </div>
      </div>
      <MobileBottomNav />
      <AIChatPanel open={aiOpen} onClose={() => setAiOpen(false)} />
    </SidebarProvider>
  );
}
