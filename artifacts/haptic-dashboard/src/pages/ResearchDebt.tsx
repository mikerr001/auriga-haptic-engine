import { useListResearchDebt, getListResearchDebtQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Lightbulb, AlertCircle, Calendar } from "lucide-react";
import { format } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";

export default function ResearchDebt() {
  const { data: debtItems, isLoading } = useListResearchDebt({
    query: { queryKey: getListResearchDebtQueryKey() }
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Research Debt</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Unvalidated assumptions and system risks requiring study</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {isLoading ? (
          Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-48 w-full" />)
        ) : debtItems?.length === 0 ? (
          <div className="p-12 text-center border border-border/50 rounded-xl bg-card/30 border-dashed">
            <p className="text-muted-foreground font-mono">No research debt logged.</p>
          </div>
        ) : (
          debtItems?.map(item => (
            <Card key={item.id} className="border-border/50 shadow-sm relative overflow-hidden">
              <div className={`absolute left-0 top-0 bottom-0 w-1 ${getPriorityColor(item.priority, true)}`} />
              <CardHeader className="pl-6 pb-2">
                <div className="flex justify-between items-start mb-2">
                  <Badge variant="outline" className="font-mono text-[10px] uppercase bg-muted/50">
                    {item.category.replace('_', ' ')}
                  </Badge>
                  <Badge variant="secondary" className={`font-mono text-[10px] ${getPriorityColor(item.priority)}`}>
                    {item.priority} priority
                  </Badge>
                </div>
                <CardTitle className="text-xl font-bold flex items-start gap-2">
                  {item.priority === 'critical' || item.priority === 'high' ? (
                    <AlertCircle className="w-5 h-5 text-destructive mt-1 shrink-0" />
                  ) : (
                    <Lightbulb className="w-5 h-5 text-accent mt-1 shrink-0" />
                  )}
                  {item.title}
                </CardTitle>
                <CardDescription className="text-sm mt-2 text-foreground/80 leading-relaxed">
                  {item.description}
                </CardDescription>
              </CardHeader>
              <CardContent className="pl-6 py-4">
                <div className="bg-muted/30 p-4 rounded-md border border-border/50">
                  <h4 className="font-mono text-xs text-muted-foreground uppercase mb-2">Unvalidated Assumptions</h4>
                  <ul className="space-y-2">
                    {item.assumptions.map((assump, i) => (
                      <li key={i} className="flex gap-2 text-sm">
                        <span className="text-muted-foreground">•</span>
                        <span>{assump}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>
              <CardFooter className="pl-6 pt-0 text-xs font-mono text-muted-foreground flex items-center gap-1.5">
                <Calendar className="w-3 h-3" />
                Logged {format(new Date(item.createdAt), 'MMM d, yyyy')}
              </CardFooter>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}

function getPriorityColor(priority: string, isBorder = false) {
  switch(priority) {
    case 'critical': return isBorder ? 'bg-destructive' : 'text-destructive bg-destructive/10 border-destructive/20';
    case 'high': return isBorder ? 'bg-accent' : 'text-accent bg-accent/10 border-accent/20';
    case 'medium': return isBorder ? 'bg-chart-1' : 'text-chart-1 bg-chart-1/10 border-chart-1/20';
    default: return isBorder ? 'bg-muted-foreground' : 'text-muted-foreground';
  }
}
