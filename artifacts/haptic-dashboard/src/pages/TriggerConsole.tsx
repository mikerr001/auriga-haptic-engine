import { useState } from "react";
import { useTriggerRaw, useTriggerDirectional, useTriggerHazard, useListPatterns, getListPatternsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Slider } from "@/components/ui/slider";
import { Zap, AlertTriangle, Compass, TerminalSquare } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function TriggerConsole() {
  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Trigger Console</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Manual invocation of haptic patterns</p>
      </div>

      <Tabs defaultValue="semantic" className="w-full">
        <TabsList className="grid w-full grid-cols-2 mb-6">
          <TabsTrigger value="semantic" className="font-mono">Semantic Triggers</TabsTrigger>
          <TabsTrigger value="raw" className="font-mono">Raw Pattern Trigger</TabsTrigger>
        </TabsList>
        
        <TabsContent value="semantic" className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <HazardTriggerForm />
            <DirectionalTriggerForm />
          </div>
        </TabsContent>
        
        <TabsContent value="raw">
          <RawTriggerForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function HazardTriggerForm() {
  const [severity, setSeverity] = useState("moderate");
  const [distance, setDistance] = useState("medium");
  const [confidence, setConfidence] = useState(85);
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const triggerHazard = useTriggerHazard();

  const handleTrigger = () => {
    triggerHazard.mutate(
      { 
        data: { 
          severity: severity as any, 
          distance: distance as any, 
          confidencePercent: confidence,
          source: "console_hazard"
        } 
      },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/queue"] });
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/events"] });
          toast({
            title: "Hazard Triggered",
            description: `Pattern: ${result.patternName} | Outcome: ${result.outcome}`,
            variant: result.outcome === "dropped_low_priority" ? "destructive" : "default"
          });
        }
      }
    );
  };

  return (
    <Card className="border-border/50 border-t-4 border-t-destructive shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <AlertTriangle className="w-5 h-5 text-destructive" />
          Hazard Warning
        </CardTitle>
        <CardDescription>Alert users to obstacles and dangers</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Severity</Label>
          <Select value={severity} onValueChange={setSeverity}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low (P10)</SelectItem>
              <SelectItem value="moderate">Moderate (P30)</SelectItem>
              <SelectItem value="high">High (P70)</SelectItem>
              <SelectItem value="critical">Critical (P95)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Distance</Label>
          <Select value={distance} onValueChange={setDistance}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="near">Near (&lt;1m)</SelectItem>
              <SelectItem value="medium">Medium (1-3m)</SelectItem>
              <SelectItem value="far">Far (&gt;3m)</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-3 pt-2">
          <div className="flex justify-between items-center">
            <Label className="font-mono text-xs text-muted-foreground">Confidence: {confidence}%</Label>
          </div>
          <Slider 
            value={[confidence]} 
            onValueChange={(val) => setConfidence(val[0])} 
            max={100} 
            step={1} 
            className="w-full"
          />
        </div>
      </CardContent>
      <CardFooter className="bg-muted/10 border-t border-border/50 pt-4">
        <Button 
          className="w-full font-mono bg-destructive text-destructive-foreground hover:bg-destructive/90" 
          onClick={handleTrigger}
          disabled={triggerHazard.isPending}
        >
          {triggerHazard.isPending ? "FIRING..." : "FIRE HAZARD EVENT"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function DirectionalTriggerForm() {
  const [direction, setDirection] = useState("center");
  const [distance, setDistance] = useState("medium");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const triggerDirectional = useTriggerDirectional();

  const handleTrigger = () => {
    triggerDirectional.mutate(
      { 
        data: { 
          direction: direction as any, 
          distance: distance as any, 
          source: "console_directional"
        } 
      },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/queue"] });
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/events"] });
          toast({
            title: "Direction Triggered",
            description: `Pattern: ${result.patternName} | Outcome: ${result.outcome}`
          });
        }
      }
    );
  };

  return (
    <Card className="border-border/50 border-t-4 border-t-chart-1 shadow-sm">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <Compass className="w-5 h-5 text-chart-1" />
          Directional Cue
        </CardTitle>
        <CardDescription>Navigation and heading instructions</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Direction</Label>
          <Select value={direction} onValueChange={setDirection}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="left">Left (90°)</SelectItem>
              <SelectItem value="slight_left">Slight Left (45°)</SelectItem>
              <SelectItem value="center">Center / Straight</SelectItem>
              <SelectItem value="slight_right">Slight Right (45°)</SelectItem>
              <SelectItem value="right">Right (90°)</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Distance</Label>
          <Select value={distance} onValueChange={setDistance}>
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="near">Near Turn</SelectItem>
              <SelectItem value="medium">Approaching Turn</SelectItem>
              <SelectItem value="far">Distant Turn</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </CardContent>
      <CardFooter className="bg-muted/10 border-t border-border/50 pt-4 mt-auto">
        <Button 
          className="w-full font-mono bg-chart-1 text-primary-foreground hover:bg-chart-1/90" 
          onClick={handleTrigger}
          disabled={triggerDirectional.isPending}
        >
          {triggerDirectional.isPending ? "FIRING..." : "FIRE DIRECTION CUE"}
        </Button>
      </CardFooter>
    </Card>
  );
}

function RawTriggerForm() {
  const [patternId, setPatternId] = useState("");
  const [priority, setPriority] = useState<number | "">("");
  
  const { data: patterns } = useListPatterns({}, { query: { queryKey: getListPatternsQueryKey() } });
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const triggerRaw = useTriggerRaw();

  const handleTrigger = () => {
    if (!patternId) return;
    
    triggerRaw.mutate(
      { 
        data: { 
          patternId,
          source: "console_raw",
          priority: priority === "" ? null : priority
        } 
      },
      {
        onSuccess: (result) => {
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/queue"] });
          queryClient.invalidateQueries({ queryKey: ["/api/haptic/events"] });
          toast({
            title: "Raw Pattern Triggered",
            description: `Pattern: ${result.patternName} | Outcome: ${result.outcome}`
          });
        }
      }
    );
  };

  return (
    <Card className="border-border/50 shadow-sm max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <TerminalSquare className="w-5 h-5 text-primary" />
          Raw Pattern Invocation
        </CardTitle>
        <CardDescription>Bypass semantic routing and invoke specific IDs</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Pattern ID</Label>
          <Select value={patternId} onValueChange={setPatternId}>
            <SelectTrigger>
              <SelectValue placeholder="Select a pattern..." />
            </SelectTrigger>
            <SelectContent>
              {patterns?.map(p => (
                <SelectItem key={p.id} value={p.id}>
                  <div className="flex justify-between items-center w-full">
                    <span>{p.name}</span>
                    <span className="text-[10px] text-muted-foreground font-mono ml-4">{p.id}</span>
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        
        <div className="space-y-2">
          <Label className="font-mono text-xs text-muted-foreground">Priority Override (Optional)</Label>
          <Input 
            type="number" 
            placeholder="Default pattern priority" 
            className="font-mono"
            value={priority}
            onChange={(e) => setPriority(e.target.value === "" ? "" : Number(e.target.value))}
          />
          <p className="text-[10px] text-muted-foreground font-mono">0-100 scale. Leaves as default if empty.</p>
        </div>
      </CardContent>
      <CardFooter className="bg-muted/10 border-t border-border/50 pt-4">
        <Button 
          className="w-full font-mono" 
          onClick={handleTrigger}
          disabled={!patternId || triggerRaw.isPending}
        >
          <Zap className="w-4 h-4 mr-2" />
          {triggerRaw.isPending ? "EXECUTING..." : "EXECUTE PATTERN"}
        </Button>
      </CardFooter>
    </Card>
  );
}
