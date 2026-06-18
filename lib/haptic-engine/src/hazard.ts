import type { HazardSeverity, DistanceLevel, HapticPattern, HapticPulse } from "./types.js";
import { getPattern } from "./patterns.js";

const HAZARD_PATTERN_MAP: Record<HazardSeverity, string> = {
  low: "hazard_low",
  moderate: "hazard_moderate",
  high: "hazard_high",
  critical: "hazard_critical",
};

export function resolveHazardPattern(
  severity: HazardSeverity,
  distance: DistanceLevel,
  confidencePercent: number = 100
): HapticPattern {
  const patternId = HAZARD_PATTERN_MAP[severity];
  const base = getPattern(patternId);
  if (!base) throw new Error(`Unknown hazard pattern: ${patternId}`);

  const pattern = structuredClone(base);

  // Near hazards escalate priority regardless of severity
  if (distance === "near") {
    pattern.priority = Math.min(100, pattern.priority + 20);
    pattern.pulses = pattern.pulses.map((p: HapticPulse) => ({
      ...p,
      intensityPercent: Math.min(100, p.intensityPercent + 10),
      gapMs: Math.max(30, p.gapMs - 20),
    }));
  } else if (distance === "far") {
    pattern.priority = Math.max(5, pattern.priority - 15);
  }

  // Low confidence → reduce intensity
  if (confidencePercent < 50) {
    const scale = confidencePercent / 100;
    pattern.pulses = pattern.pulses.map((p: HapticPulse) => ({
      ...p,
      intensityPercent: Math.max(10, Math.round(p.intensityPercent * scale)),
    }));
  }

  // Critical at near distance → add escalation pulse burst
  if (severity === "critical" && distance === "near") {
    pattern.pulses = [
      ...pattern.pulses,
      { intensityPercent: 100, durationMs: 50, gapMs: 30 },
      { intensityPercent: 100, durationMs: 50, gapMs: 0 },
    ];
    pattern.totalDurationMs += 130;
  }

  return pattern;
}

export function shouldEscalate(
  current: HazardSeverity,
  incoming: HazardSeverity
): boolean {
  const levels: HazardSeverity[] = ["low", "moderate", "high", "critical"];
  return levels.indexOf(incoming) > levels.indexOf(current);
}
