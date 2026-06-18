import { useGetQueue, getGetQueueQueryKey, useClearQueue, useProcessQueue } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ListOrdered, Trash2, Play, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

export default function QueueManager() {
  const { data: queue, isLoading } = useGetQueue({
    query: {
      queryKey: getGetQueueQueryKey(),
      refetchInterval: 2000
    }
  });

  const queryClient = useQueryClient();
  const { toast } = useToast();
  const clearQueue = useClearQueue();
  const processQueue = useProcessQueue();

  const handleClear = () => {
    clearQueue.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getGetQueueQueryKey() });
        toast({ title: "Queue Cleared" });
      }
    });
  };

  const handleProcess = () => {
    processQueue.mutate(undefined, {
      onSuccess: (res) => {
        queryClient.invalidateQueries({ queryKey: getGetQueueQueryKey() });
        toast({ title: "Queue Processed", description: res.message });
      }
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Queue Manager</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Priority-based delivery buffer</p>
        </div>
        
        <div className="flex gap-2">
          <Button variant="outline" size="sm" className="font-mono text-xs" onClick={handleProcess} disabled={processQueue.isPending || !queue?.size}>
            <Play className="w-3 h-3 mr-2" /> FORCE PROCESS
          </Button>
          <Button variant="destructive" size="sm" className="font-mono text-xs" onClick={handleClear} disabled={clearQueue.isPending || (!queue?.size && !queue?.activeItem)}>
            <Trash2 className="w-3 h-3 mr-2" /> CLEAR QUEUE
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard label="Current Size" value={queue?.size} loading={isLoading} />
        <MetricCard label="Total Delivered" value={queue?.totalDelivered} loading={isLoading} />
        <MetricCard label="Total Expired" value={queue?.totalExpired} loading={isLoading} />
        <MetricCard label="Total Dropped" value={queue?.totalDropped} loading={isLoading} />
      </div>

      <Card className="border-border/50 shadow-sm">
        <CardHeader className="border-b border-border/50 bg-muted/10">
          <CardTitle className="text-lg flex items-center gap-2">
            <ListOrdered className="w-5 h-5 text-primary" />
            Live Queue Buffer
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/20 hover:bg-muted/20">
                <TableHead className="w-16 font-mono text-xs">POS</TableHead>
                <TableHead className="font-mono text-xs">PATTERN</TableHead>
                <TableHead className="font-mono text-xs">PRIORITY</TableHead>
                <TableHead className="font-mono text-xs">SOURCE</TableHead>
                <TableHead className="text-right font-mono text-xs">ENQUEUED</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array(3).fill(0).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={5}><Skeleton className="h-8 w-full" /></TableCell>
                  </TableRow>
                ))
              ) : queue?.activeItem || (queue?.items && queue.items.length > 0) ? (
                <>
                  {queue.activeItem && (
                    <TableRow className="bg-primary/5 border-l-2 border-l-primary">
                      <TableCell className="font-mono text-xs font-bold text-primary">ACTV</TableCell>
                      <TableCell className="font-medium flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary animate-pulse" />
                        {queue.activeItem.patternName}
                        <Badge variant="outline" className="text-[9px] border-primary text-primary ml-2 py-0">RUNNING</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{queue.activeItem.priority}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{queue.activeItem.source}</TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {format(new Date(queue.activeItem.enqueuedAt), 'HH:mm:ss.SSS')}
                      </TableCell>
                    </TableRow>
                  )}
                  {queue.items?.map((item, idx) => (
                    <TableRow key={item.id} className="opacity-80">
                      <TableCell className="font-mono text-xs text-muted-foreground">{idx + 1}</TableCell>
                      <TableCell className="font-medium">{item.patternName}</TableCell>
                      <TableCell className="font-mono text-xs">{item.priority}</TableCell>
                      <TableCell className="font-mono text-xs text-muted-foreground">{item.source}</TableCell>
                      <TableCell className="text-right font-mono text-xs text-muted-foreground">
                        {format(new Date(item.enqueuedAt), 'HH:mm:ss.SSS')}
                      </TableCell>
                    </TableRow>
                  ))}
                </>
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-32 text-center text-muted-foreground font-mono text-sm">
                    Queue is empty
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function MetricCard({ label, value, loading }: { label: string, value?: number, loading: boolean }) {
  return (
    <Card className="border-border/50">
      <CardContent className="p-4">
        <p className="text-xs font-mono text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
        {loading ? (
          <Skeleton className="h-8 w-16" />
        ) : (
          <p className="text-2xl font-bold tracking-tight">{value !== undefined ? value : '-'}</p>
        )}
      </CardContent>
    </Card>
  );
}
