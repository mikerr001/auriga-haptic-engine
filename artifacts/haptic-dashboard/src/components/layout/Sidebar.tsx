import { Link, useLocation } from "wouter";
import { 
  Activity, 
  Library, 
  Zap, 
  ListOrdered, 
  Watch, 
  CheckCircle2, 
  Lightbulb,
  TerminalSquare
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { useGetQueue } from "@workspace/api-client-react";

export function Sidebar() {
  const [location] = useLocation();
  const { data: queue } = useGetQueue();

  const navItems = [
    { href: "/", label: "Dashboard", icon: Activity },
    { href: "/patterns", label: "Pattern Library", icon: Library },
    { href: "/trigger", label: "Trigger Console", icon: Zap },
    { href: "/queue", label: "Queue Manager", icon: ListOrdered, badge: queue?.size ? queue.size : null },
    { href: "/wearables", label: "Wearables", icon: Watch },
    { href: "/validate", label: "Validation Suite", icon: CheckCircle2 },
    { href: "/research", label: "Research Debt", icon: Lightbulb },
  ];

  return (
    <aside className="w-64 bg-card border-r border-border/50 flex flex-col h-full flex-shrink-0">
      <div className="h-16 flex items-center px-6 border-b border-border/50">
        <TerminalSquare className="w-6 h-6 text-primary mr-3" />
        <div className="flex flex-col">
          <span className="font-mono font-bold tracking-tight text-sm">AURIGA ENGINE</span>
          <span className="text-[10px] text-muted-foreground uppercase tracking-widest leading-none">Haptic Control</span>
        </div>
      </div>
      
      <nav className="flex-1 py-6 px-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location === item.href;
          return (
            <Link key={item.href} href={item.href}>
              <div
                className={cn(
                  "flex items-center px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer transition-colors group",
                  isActive 
                    ? "bg-primary/10 text-primary" 
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                )}
              >
                <item.icon className={cn("w-4 h-4 mr-3", isActive ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                <span className="flex-1">{item.label}</span>
                {item.badge !== undefined && item.badge !== null && item.badge > 0 && (
                  <Badge variant={isActive ? "default" : "secondary"} className="h-5 px-1.5 min-w-5 flex items-center justify-center text-[10px]">
                    {item.badge}
                  </Badge>
                )}
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-border/50">
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span className="font-mono">SYS.STATUS</span>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-chart-1 animate-pulse" />
            <span className="uppercase font-mono text-[10px]">Online</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
