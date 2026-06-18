import type { Direction, DistanceLevel, Urgency, HapticPattern, HapticPulse } from "./types.js";
import { getPattern } from "./patterns.js";

const DIRECTIONAL_PATTERN_MAP: Record<Direction, string> = {
  left: "dir_left",
  slight_left: "dir_slight_left",
  center: "dir_center",
  slight_right: "dir_slight_right",
  right: "dir_right",
};

export function resolveDirectionalPattern(
  direction: Direction,
  distance: DistanceLevel,
  confidencePercent: number = 100,
  urgency: Urgency = "normal"
): HapticPattern {
  const baseId = DIRECTIONAL_PATTERN_MAP[direction];
  const base = getPattern(baseId);
  if (!base) throw new Error(`Unknown directional pattern: ${baseId}`);

  const pattern = structuredClone(base);

  // Confidence modulation: below 60% → downscale intensity significantly
  if (confidencePercent < 60) {
    const scale = confidencePercent / 100;
    pattern.pulses = pattern.pulses.map((pulse: HapticPulse) => ({
      ...pulse,
      intensityPercent: Math.max(10, Math.round(pulse.intensityPercent * scale)),
    }));
    pattern.id = `${pattern.id}_uncertain`;
    pattern.name = `${pattern.name} (uncertain)`;
  }

  // Distance modulation: near → increase gaps frequency, far → lengthen gaps
  if (distance === "near") {
    pattern.priority += 10;
  } else if (distance === "far") {
    pattern.priority = Math.max(10, pattern.priority - 10);
  }

  // Urgency escalation
  if (urgency === "high") {
    pattern.priority = Math.min(100, pattern.priority + 15);
    pattern.pulses = pattern.pulses.map((pulse: HapticPulse) => ({
      ...pulse,
      intensityPercent: Math.min(100, pulse.intensityPercent + 15),
    }));
  } else if (urgency === "low") {
    pattern.priority = Math.max(5, pattern.priority - 10);
  }

  return pattern;
}
