import { useListWearables, getListWearablesQueryKey, useRegisterWearable, useRemoveWearable } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Watch, Smartphone, Activity, Plus, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";

export default function Wearables() {
  const { data: wearables, isLoading } = useListWearables({
    query: { queryKey: getListWearablesQueryKey() }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Wearable Devices</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Actuator endpoints and device registry</p>
        </div>
        
        <RegisterDeviceDialog />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {wearables?.map(device => (
          <DeviceCard key={device.id} device={device} />
        ))}
        {wearables?.length === 0 && (
          <div className="col-span-full p-12 text-center border border-border/50 rounded-xl bg-card/30 border-dashed">
            <Watch className="w-8 h-8 mx-auto mb-3 opacity-20 text-muted-foreground" />
            <p className="text-muted-foreground font-mono">No devices registered</p>
          </div>
        )}
      </div>
    </div>
  );
}

function DeviceCard({ device }: { device: any }) {
  const removeWearable = useRemoveWearable();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const handleRemove = () => {
    removeWearable.mutate(
      { deviceId: device.id },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWearablesQueryKey() });
          toast({ title: "Device removed" });
        }
      }
    );
  };

  return (
    <Card className="border-border/50 shadow-sm overflow-hidden flex flex-col">
      <CardHeader className="pb-4 border-b border-border/50 bg-muted/5 flex flex-row items-start justify-between space-y-0">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <DeviceIcon type={device.type} />
            {device.name}
          </CardTitle>
          <CardDescription className="font-mono text-xs mt-1.5 flex items-center gap-2">
            <span className="truncate w-24" title={device.id}>{device.id.split('-')[0]}</span>
            {device.active ? (
              <span className="flex items-center text-chart-1"><span className="w-1.5 h-1.5 rounded-full bg-chart-1 mr-1" /> Active</span>
            ) : (
              <span className="flex items-center text-muted-foreground"><span className="w-1.5 h-1.5 rounded-full bg-muted-foreground mr-1" /> Offline</span>
            )}
          </CardDescription>
        </div>
        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive" onClick={handleRemove} disabled={removeWearable.isPending}>
          <Trash2 className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="p-4 flex-1 flex flex-col">
        <div className="space-y-4 flex-1">
          <div>
            <Label className="text-[10px] font-mono uppercase text-muted-foreground mb-1.5 block">Capabilities</Label>
            <div className="flex flex-wrap gap-1.5">
              {device.capabilities.map((cap: string) => (
                <Badge key={cap} variant="secondary" className="font-mono text-[9px] px-1.5 py-0">
                  {cap}
                </Badge>
              ))}
            </div>
          </div>
        </div>
        <div className="mt-4 pt-4 border-t border-border/50 text-[10px] font-mono text-muted-foreground">
          Registered: {format(new Date(device.registeredAt), 'MMM d, yyyy HH:mm')}
        </div>
      </CardContent>
    </Card>
  );
}

function DeviceIcon({ type }: { type: string }) {
  switch (type) {
    case 'smartphone': return <Smartphone className="w-4 h-4 text-primary" />;
    case 'smartwatch': return <Watch className="w-4 h-4 text-primary" />;
    default: return <Activity className="w-4 h-4 text-primary" />;
  }
}

function RegisterDeviceDialog() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [type, setType] = useState("smartphone");
  
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const registerWearable = useRegisterWearable();

  const handleRegister = () => {
    registerWearable.mutate(
      { data: { name, type: type as any, capabilities: ["basic_vibration"] } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListWearablesQueryKey() });
          setOpen(false);
          setName("");
          toast({ title: "Device registered" });
        }
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button className="font-mono text-xs">
          <Plus className="w-4 h-4 mr-2" /> ADD DEVICE
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Register New Wearable</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Device Name</Label>
            <Input value={name} onChange={e => setName(e.target.value)} placeholder="e.g. User Test Watch 01" />
          </div>
          <div className="space-y-2">
            <Label>Device Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="smartphone">Smartphone</SelectItem>
                <SelectItem value="smartwatch">Smartwatch</SelectItem>
                <SelectItem value="haptic_belt">Haptic Belt</SelectItem>
                <SelectItem value="wrist_band">Wrist Band</SelectItem>
                <SelectItem value="custom">Custom Rig</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
          <Button onClick={handleRegister} disabled={!name || registerWearable.isPending}>Register</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
