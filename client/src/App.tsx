import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch, useLocation } from "wouter";
import { Suspense, lazy, useEffect } from "react";
import ErrorBoundary from "./components/ErrorBoundary";
import { LanguageProvider } from "./contexts/LanguageContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

// Route-level code splitting: heavy pages load on demand (Home + NotFound stay
// in the main chunk so first paint and the fallback route never suspend).
const Workspace = lazy(() => import("@/pages/Workspace"));
const AcceptInvitation = lazy(() => import("@/pages/AcceptInvitation"));

function Router() {
  return (
    <Suspense fallback={null}>
      <Switch>
        <Route path="/" component={Home} />
        <Route path="/workspace" component={Workspace} />
        <Route path="/accept-invitation" component={AcceptInvitation} />
        <Route path="/404" component={NotFound} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function ResumeInvitationAfterLogin() {
  const [, setLocation] = useLocation();
  useEffect(() => {
    const token = localStorage.getItem("revora-pending-invitation-token");
    if (token && window.location.pathname === "/") setLocation(`/accept-invitation?token=${encodeURIComponent(token)}`);
  }, [setLocation]);
  return null;
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <LanguageProvider>
          <TooltipProvider>
            <Toaster richColors position="top-right" />
            <ResumeInvitationAfterLogin />
            <Router />
          </TooltipProvider>
        </LanguageProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
