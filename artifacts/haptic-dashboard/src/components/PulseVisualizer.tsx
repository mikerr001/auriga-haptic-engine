import React from "react";
import { HapticPulse } from "@workspace/api-client-react";

interface PulseVisualizerProps {
  pulses: HapticPulse[];
  totalDurationMs: number;
}

export function PulseVisualizer({ pulses, totalDurationMs }: PulseVisualizerProps) {
  if (!pulses || pulses.length === 0) {
    return <div className="h-8 flex items-center text-xs text-muted-foreground font-mono">No pulse data</div>;
  }

  // Ensure we don't divide by zero
  const maxDuration = Math.max(totalDurationMs, 100);

  return (
    <div className="h-10 w-full flex items-center bg-muted/20 rounded border border-border/50 overflow-hidden p-1 relative">
      <div className="absolute inset-0 bg-[linear-gradient(90deg,var(--color-border)_1px,transparent_1px)] bg-[size:10%_100%] opacity-20 pointer-events-none" />
      
      {pulses.map((pulse, i) => {
        const widthPercent = (pulse.durationMs / maxDuration) * 100;
        const gapPercent = (pulse.gapMs / maxDuration) * 100;
        const intensityOpacity = Math.max(0.1, pulse.intensityPercent / 100);
        
        return (
          <React.Fragment key={i}>
            <div 
              className="h-full bg-primary rounded-sm transition-all relative overflow-hidden group"
              style={{ width: `${widthPercent}%`, opacity: intensityOpacity }}
            >
              <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent pointer-events-none" />
              {/* Tooltip on hover conceptually */}
              <div className="absolute opacity-0 group-hover:opacity-100 inset-0 flex items-center justify-center bg-black/60 text-[8px] text-white font-mono z-10">
                {pulse.intensityPercent}%
              </div>
            </div>
            {pulse.gapMs > 0 && (
              <div 
                className="h-full border-y border-transparent"
                style={{ width: `${gapPercent}%` }}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
}
