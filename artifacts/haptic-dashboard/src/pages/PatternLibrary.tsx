import { useState } from "react";
import { useListPatterns, getListPatternsQueryKey, ListPatternsCategory, HapticPattern } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Search, Filter, AlertCircle, MapPin, Compass, CheckSquare, Settings } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { PulseVisualizer } from "@/components/PulseVisualizer";

export default function PatternLibrary() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const { data: patterns, isLoading } = useListPatterns(
    categoryFilter !== "all" ? { category: categoryFilter as ListPatternsCategory } : {}, 
    { query: { queryKey: getListPatternsQueryKey(categoryFilter !== "all" ? { category: categoryFilter as ListPatternsCategory } : {}) } }
  );

  const filteredPatterns = patterns?.filter(p => 
    p.name.toLowerCase().includes(search.toLowerCase()) || 
    p.description.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Pattern Library</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Standardized vocabulary for tactile communication</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input 
            placeholder="Search patterns by name or description..." 
            className="pl-9 font-mono bg-card"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-48">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="bg-card">
              <Filter className="w-4 h-4 mr-2 text-muted-foreground" />
              <SelectValue placeholder="All Categories" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              <SelectItem value="directional">Directional</SelectItem>
              <SelectItem value="hazard">Hazard</SelectItem>
              <SelectItem value="distance">Distance</SelectItem>
              <SelectItem value="confirmation">Confirmation</SelectItem>
              <SelectItem value="system">System</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map(i => <Skeleton key={i} className="h-64 w-full rounded-xl" />)}
        </div>
      ) : filteredPatterns?.length === 0 ? (
        <div className="p-12 text-center border border-border/50 rounded-xl bg-card/30 border-dashed">
          <p className="text-muted-foreground font-mono">No patterns found matching current filters.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredPatterns?.map(pattern => (
            <PatternCard key={pattern.id} pattern={pattern} />
          ))}
        </div>
      )}
    </div>
  );
}

function PatternCard({ pattern }: { pattern: HapticPattern }) {
  return (
    <Card className="border-border/50 bg-card overflow-hidden flex flex-col group hover:border-primary/50 transition-colors">
      <CardHeader className="pb-3 border-b border-border/50 bg-muted/10">
        <div className="flex justify-between items-start mb-2">
          <Badge variant="outline" className={`font-mono text-[10px] uppercase ${getCategoryColor(pattern.category)}`}>
            <CategoryIcon category={pattern.category} className="w-3 h-3 mr-1 inline-block" />
            {pattern.category}
          </Badge>
          <Badge variant="secondary" className="font-mono text-[10px]">
            PRI {pattern.priority}
          </Badge>
        </div>
        <CardTitle className="text-lg font-bold tracking-tight group-hover:text-primary transition-colors">
          {pattern.name}
        </CardTitle>
        <CardDescription className="text-xs mt-1 line-clamp-2 min-h-8">
          {pattern.description}
        </CardDescription>
      </CardHeader>
      
      <CardContent className="p-4 flex-1 flex flex-col">
        <div className="mb-4">
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground mb-1">
            <span>PULSE SIGNATURE</span>
            <span>{pattern.totalDurationMs}ms</span>
          </div>
          <PulseVisualizer pulses={pattern.pulses} totalDurationMs={pattern.totalDurationMs} />
        </div>
        
        <div className="mt-auto grid grid-cols-2 gap-2 text-[10px] font-mono text-muted-foreground border-t border-border/50 pt-3">
          <div>
            <span className="opacity-70 block mb-0.5">PULSES</span>
            <span className="text-foreground font-medium">{pattern.pulses.length} segments</span>
          </div>
          <div>
            <span className="opacity-70 block mb-0.5">MAX INTENSITY</span>
            <span className="text-foreground font-medium">
              {Math.max(...pattern.pulses.map(p => p.intensityPercent))}%
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function getCategoryColor(category: string) {
  switch(category) {
    case 'hazard': return 'text-destructive border-destructive/30 bg-destructive/5';
    case 'directional': return 'text-chart-1 border-chart-1/30 bg-chart-1/5';
    case 'distance': return 'text-chart-2 border-chart-2/30 bg-chart-2/5';
    case 'confirmation': return 'text-chart-3 border-chart-3/30 bg-chart-3/5';
    default: return 'text-muted-foreground';
  }
}

function CategoryIcon({ category, className }: { category: string, className?: string }) {
  switch(category) {
    case 'hazard': return <AlertCircle className={className} />;
    case 'directional': return <Compass className={className} />;
    case 'distance': return <MapPin className={className} />;
    case 'confirmation': return <CheckSquare className={className} />;
    default: return <Settings className={className} />;
  }
}
