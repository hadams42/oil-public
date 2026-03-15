import { useState } from "react";
import { Outlet, useLocation } from "react-router";
import { Sidebar } from "./Sidebar";
import { Header } from "./Header";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { TooltipProvider } from "@/components/ui/tooltip";

const ROUTE_TITLES: Record<string, string> = {
  "/": "Overview",
  "/network": "Network Explorer",
  "/map": "Geopolitical Map",
  "/scenarios": "Scenario Simulator",
  "/supply-risk": "Supply & Risk Analysis",
  "/chokepoints": "Chokepoint Analysis",
  "/resilience": "Resilience Outlook",
};

function getTitle(pathname: string): string {
  if (pathname.startsWith("/country/")) {
    return decodeURIComponent(pathname.replace("/country/", ""));
  }
  return ROUTE_TITLES[pathname] ?? "Dashboard";
}

export function PageShell() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const title = getTitle(location.pathname);

  return (
    <TooltipProvider>
      <div className="flex h-screen overflow-hidden bg-background text-foreground">
        {/* Desktop sidebar */}
        <div className="hidden md:flex">
          <Sidebar />
        </div>

        {/* Mobile drawer */}
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="w-56 p-0">
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <Sidebar onNavigate={() => setDrawerOpen(false)} />
          </SheetContent>
        </Sheet>

        <div className="flex flex-1 flex-col overflow-hidden min-h-0">
          <Header
            title={title}
            onMenuClick={() => setDrawerOpen(true)}
          />
          <ScrollArea className="flex-1 min-h-0">
            <main className="p-4 lg:p-6">
              <Outlet />
            </main>
          </ScrollArea>
        </div>
      </div>
    </TooltipProvider>
  );
}
