import { useGetStats, getGetStatsQueryKey, useListEvents, getListEventsQueryKey, useGetQueue, getGetQueueQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Activity, Zap, CheckCircle2, Clock, XCircle, Ban, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format, formatDistanceToNow } from "date-fns";

export default function Dashboard() {
  const { data: stats, isLoading: statsLoading } = useGetStats({
    query: {
      queryKey: getGetStatsQueryKey(),
      refetchInterval: 3000
    }
  });

  const { data: events, isLoading: eventsLoading } = useListEvents({ limit: 10 }, {
    query: {
      queryKey: getListEventsQueryKey({ limit: 10 }),
      refetchInterval: 3000
    }
  });

  const { data: queue, isLoading: queueLoading } = useGetQueue({
    query: {
      queryKey: getGetQueueQueryKey(),
      refetchInterval: 3000
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">System Telemetry</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Live engine statistics and event log</p>
        </div>
        
        {stats && (
          <div className="flex items-center gap-4 bg-muted/30 px-4 py-2 rounded-lg border border-border/50">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-primary" />
              <span className="text-xs font-mono text-muted-foreground">UPTIME</span>
            </div>
            <span className="font-mono text-sm font-medium">
              {Math.floor(stats.uptime / 3600)}h {Math.floor((stats.uptime % 3600) / 60)}m {Math.floor(stats.uptime % 60)}s
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard 
          title="Delivery Rate" 
          value={stats ? `${(stats.deliveryRate * 100).toFixed(1)}%` : null} 
          icon={CheckCircle2} 
          loading={statsLoading}
          description="Successful deliveries"
          color="text-chart-1"
        />
        <StatCard 
          title="Active Queue" 
          value={stats?.queueSize.toString()} 
          icon={ListOrderedIcon} 
          loading={statsLoading}
          description="Patterns waiting"
          color="text-chart-2"
        />
        <StatCard 
          title="Total Events" 
          value={stats?.totalEventsLogged.toString()} 
          icon={Zap} 
          loading={statsLoading}
          description="Processed since boot"
          color="text-chart-3"
        />
        <StatCard 
          title="Dropped" 
          value={stats?.totalDropped.toString()} 
          icon={Ban} 
          loading={statsLoading}
          description="Failed or expired"
          color="text-destructive"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-border/50 shadow-sm bg-card/50 backdrop-blur">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Recent Events
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {eventsLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3, 4, 5].map(i => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : events && events.length > 0 ? (
              <div className="divide-y divide-border/50">
                {events.map((event) => (
                  <div key={event.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors">
                    <div className="flex items-center gap-4">
                      <OutcomeIcon outcome={event.outcome} />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-sm">{event.patternName}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-muted text-muted-foreground">
                            PRI {event.priority}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground font-mono mt-1">
                          {event.source} • {event.id.split('-')[0]}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-mono text-foreground/80">
                        {format(new Date(event.timestamp), 'HH:mm:ss.SSS')}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDistanceToNow(new Date(event.timestamp), { addSuffix: true })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground">
                <AlertTriangle className="w-8 h-8 mx-auto mb-3 opacity-20" />
                <p>No recent events</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border-border/50 shadow-sm bg-card/50 backdrop-blur flex flex-col">
          <CardHeader className="border-b border-border/50 pb-4">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-chart-2" />
              Queue State
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0 flex-1 overflow-auto">
            {queueLoading ? (
              <div className="p-6 space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : queue && queue.items.length > 0 ? (
              <div className="divide-y divide-border/50">
                {queue.activeItem && (
                  <div className="p-4 bg-primary/5 border-l-2 border-primary">
                    <div className="text-[10px] font-mono text-primary font-bold mb-2 tracking-widest uppercase">Currently Executing</div>
                    <div className="font-medium text-sm">{queue.activeItem.patternName}</div>
                    <div className="text-xs text-muted-foreground font-mono mt-1">Source: {queue.activeItem.source}</div>
                  </div>
                )}
                {queue.items.map((item, idx) => (
                  <div key={item.id} className="p-4 flex items-start gap-3 opacity-80">
                    <div className="w-5 h-5 rounded bg-muted flex items-center justify-center text-[10px] font-mono shrink-0 mt-0.5">
                      {idx + 1}
                    </div>
                    <div>
                      <div className="font-medium text-sm">{item.patternName}</div>
                      <div className="text-xs text-muted-foreground font-mono mt-1">
                        PRI {item.priority} • {item.source}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-muted-foreground h-full flex flex-col items-center justify-center">
                <div className="w-12 h-12 rounded-full bg-muted/50 flex items-center justify-center mb-3">
                  <CheckCircle2 className="w-6 h-6 text-muted-foreground/50" />
                </div>
                <p className="font-medium text-foreground/70">Queue is empty</p>
                <p className="text-sm mt-1 text-muted-foreground/70">Engine is idle</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function ListOrderedIcon(props: any) {
  return <Clock {...props} />;
}

function StatCard({ title, value, icon: Icon, loading, description, color }: any) {
  return (
    <Card className="border-border/50 shadow-sm">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div className="space-y-2">
            <p className="text-sm font-medium text-muted-foreground uppercase tracking-wider font-mono">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <p className="text-3xl font-bold tracking-tight">{value || "0"}</p>
            )}
          </div>
          <div className={`p-2 bg-muted/50 rounded-md ${color}`}>
            <Icon className="w-5 h-5" />
          </div>
        </div>
        <p className="text-xs text-muted-foreground mt-4 font-mono">{description}</p>
      </CardContent>
    </Card>
  );
}

function OutcomeIcon({ outcome }: { outcome: string }) {
  switch (outcome) {
    case 'delivered':
      return <CheckCircle2 className="w-5 h-5 text-chart-1" />;
    case 'expired':
      return <Clock className="w-5 h-5 text-chart-4" />;
    case 'dropped':
    case 'overridden':
      return <XCircle className="w-5 h-5 text-destructive" />;
    case 'enqueued':
      return <Clock className="w-5 h-5 text-chart-2" />;
    default:
      return <Activity className="w-5 h-5 text-muted-foreground" />;
  }
}
