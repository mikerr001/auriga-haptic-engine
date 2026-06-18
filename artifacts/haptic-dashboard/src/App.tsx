import { Switch, Route, Router as WouterRouter } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";

import { Shell } from "@/components/layout/Shell";
import Dashboard from "@/pages/Dashboard";
import PatternLibrary from "@/pages/PatternLibrary";
import TriggerConsole from "@/pages/TriggerConsole";
import QueueManager from "@/pages/QueueManager";
import Wearables from "@/pages/Wearables";
import Validation from "@/pages/Validation";
import ResearchDebt from "@/pages/ResearchDebt";
import NotFound from "@/pages/not-found";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

function Router() {
  return (
    <Shell>
      <Switch>
        <Route path="/" component={Dashboard} />
        <Route path="/patterns" component={PatternLibrary} />
        <Route path="/trigger" component={TriggerConsole} />
        <Route path="/queue" component={QueueManager} />
        <Route path="/wearables" component={Wearables} />
        <Route path="/validate" component={Validation} />
        <Route path="/research" component={ResearchDebt} />
        <Route component={NotFound} />
      </Switch>
    </Shell>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="dark" storageKey="vite-ui-theme">
        <TooltipProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
