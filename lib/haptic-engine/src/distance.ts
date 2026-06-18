import type { DistanceLevel, HapticPattern } from "./types.js";
import { getPattern } from "./patterns.js";

const DISTANCE_PATTERN_MAP: Record<DistanceLevel, string> = {
  near: "dist_near",
  medium: "dist_medium",
  far: "dist_far",
};

export function resolveDistancePattern(distance: DistanceLevel): HapticPattern {
  const patternId = DISTANCE_PATTERN_MAP[distance];
  const base = getPattern(patternId);
  if (!base) throw new Error(`Unknown distance pattern: ${patternId}`);
  return structuredClone(base);
}

/**
 * Encode distance as pulse frequency:
 * near   → rapid pulses (40ms on/40ms off)
 * medium → medium pulses (80ms on/200ms off)
 * far    → single long pulse (150ms)
 */
export function describeDistanceEncoding(distance: DistanceLevel): string {
  switch (distance) {
    case "near":
      return "4 rapid pulses (40ms on / 40ms gap) — high frequency conveys urgency/closeness";
    case "medium":
      return "2 medium pulses (80ms on / 200ms gap) — moderate frequency conveys intermediate proximity";
    case "far":
      return "1 single long pulse (150ms) — low frequency conveys distance";
  }
}
