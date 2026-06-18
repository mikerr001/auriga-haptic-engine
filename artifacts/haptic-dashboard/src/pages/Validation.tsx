import { useState } from "react";
import { useRunValidation } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { CheckCircle2, XCircle, AlertTriangle, PlayCircle, ShieldCheck, Badge } from "lucide-react";

export default function Validation() {
  const [adversarial, setAdversarial] = useState(false);
  const [genDebt, setGenDebt] = useState(false);
  
  const runValidation = useRunValidation();
  const report = runValidation.data;

  const handleRun = () => {
    runValidation.mutate({
      data: { adversarial, generateResearchDebt: genDebt }
    });
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Validation Suite</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Automated testing of vocabulary rules and queue prioritization</p>
      </div>

      <Card className="border-border/50 border-t-4 border-t-primary shadow-sm bg-card/50">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="space-y-4 flex-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-6 h-6 text-primary" />
                <h3 className="text-xl font-bold">Execution Configuration</h3>
              </div>
              <div className="space-y-3 pl-8">
                <div className="flex items-center space-x-2">
                  <Checkbox id="adv" checked={adversarial} onCheckedChange={(c) => setAdversarial(!!c)} />
                  <Label htmlFor="adv" className="font-mono text-sm cursor-pointer">Include Adversarial Scenarios (Flood/Override testing)</Label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="debt" checked={genDebt} onCheckedChange={(c) => setGenDebt(!!c)} />
                  <Label htmlFor="debt" className="font-mono text-sm cursor-pointer">Log failures as Research Debt</Label>
                </div>
              </div>
            </div>
            <Button 
              size="lg" 
              className="w-full md:w-auto font-mono shrink-0 h-16 px-8 text-base shadow-lg"
              onClick={handleRun}
              disabled={runValidation.isPending}
            >
              <PlayCircle className="w-5 h-5 mr-2" />
              {runValidation.isPending ? "RUNNING VALIDATION..." : "RUN FULL SUITE"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {runValidation.isPending && (
        <Card className="border-border/50 p-12 text-center animate-pulse">
          <div className="max-w-md mx-auto space-y-4">
            <h3 className="font-mono text-lg text-primary">EXECUTING TEST VECTORS</h3>
            <Progress value={45} className="h-2" />
            <p className="text-xs font-mono text-muted-foreground">Simulating high-contention queue states...</p>
          </div>
        </Card>
      )}

      {report && !runValidation.isPending && (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <Card className={`border-2 ${report.passed ? 'border-chart-1' : 'border-destructive'}`}>
            <CardContent className="p-8 text-center flex flex-col items-center">
              {report.passed ? (
                <CheckCircle2 className="w-16 h-16 text-chart-1 mb-4" />
              ) : (
                <XCircle className="w-16 h-16 text-destructive mb-4" />
              )}
              <h2 className="text-3xl font-bold mb-2">
                {report.passed ? 'SUITE PASSED' : 'SUITE FAILED'}
              </h2>
              <div className="text-4xl font-bold font-mono tracking-tighter mb-4">
                SCORE: {report.score}/100
              </div>
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="border-border/50 shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border/50">
                <CardTitle className="text-lg">Weaknesses</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {report.weaknesses.length > 0 ? (
                  <ul className="space-y-3">
                    {report.weaknesses.map((w, i) => (
                      <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                        <AlertTriangle className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                        <span>{w}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No major weaknesses identified.</p>
                )}
              </CardContent>
            </Card>

            <Card className="border-border/50 shadow-sm">
              <CardHeader className="bg-muted/10 border-b border-border/50">
                <CardTitle className="text-lg">Recommendations</CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                {report.recommendations.length > 0 ? (
                  <ul className="space-y-3">
                    {report.recommendations.map((r, i) => (
                      <li key={i} className="flex gap-3 text-sm text-muted-foreground">
                        <div className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-1.5" />
                        <span>{r}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground italic">No immediate recommendations.</p>
                )}
              </CardContent>
            </Card>
          </div>

          <h3 className="text-xl font-bold tracking-tight mt-8">Scenario Results</h3>
          <div className="space-y-4">
            {report.scenarios.map((scenario, i) => (
              <Card key={i} className="border-border/50 overflow-hidden">
                <div className="flex border-b border-border/50">
                  <div className={`w-2 ${scenario.passed ? 'bg-chart-1' : 'bg-destructive'}`} />
                  <div className="flex-1 p-4 flex justify-between items-center bg-muted/5">
                    <div>
                      <h4 className="font-bold text-lg">{scenario.name}</h4>
                      <p className="text-sm text-muted-foreground">{scenario.description}</p>
                    </div>
                    <Badge variant={scenario.passed ? "default" : "destructive"} className={scenario.passed ? "bg-chart-1/20 text-chart-1 hover:bg-chart-1/30" : ""}>
                      {scenario.passed ? 'PASS' : 'FAIL'}
                    </Badge>
                  </div>
                </div>
                <div className="p-4 bg-card">
                  <p className="text-sm font-mono">{scenario.details}</p>
                  <div className="flex gap-6 mt-4 text-xs font-mono text-muted-foreground">
                    <span>Events: {scenario.eventsGenerated}</span>
                    <span>Conflicts Resolved: {scenario.conflictsResolved}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// Ensure Card used above in loading state is defined correctly, substituting Card component wrapper
const CardCard = ({ children, className }: any) => <Card className={className}>{children}</Card>;
