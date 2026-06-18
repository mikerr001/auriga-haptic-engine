import type { HapticPattern } from "./types.js";
import { getPattern } from "./patterns.js";

export type ConfidenceLevel = "high" | "moderate" | "low" | "very_low";

/**
 * Confidence-Aware Haptic Adapter.
 *
 * Maps detection confidence to pattern modifications:
 *   high (≥80%):     deliver as-is
 *   moderate (50-79%): slight intensity reduction (-20%)
 *   low (25-49%):    significant intensity reduction, add uncertainty prefix pulse
 *   very_low (<25%): substitute with sys_uncertain pattern or suppress
 */
export class ConfidenceAwareHaptics {
  classify(confidencePercent: number): ConfidenceLevel {
    if (confidencePercent >= 80) return "high";
    if (confidencePercent >= 50) return "moderate";
    if (confidencePercent >= 25) return "low";
    return "very_low";
  }

  adapt(pattern: HapticPattern, confidencePercent: number): HapticPattern {
    const level = this.classify(confidencePercent);

    switch (level) {
      case "high":
        return pattern;

      case "moderate": {
        const adapted = structuredClone(pattern);
        adapted.pulses = adapted.pulses.map((p) => ({
          ...p,
          intensityPercent: Math.max(20, Math.round(p.intensityPercent * 0.8)),
        }));
        adapted.metadata = { ...adapted.metadata, confidenceLevel: "moderate", confidencePercent };
        return adapted;
      }

      case "low": {
        const adapted = structuredClone(pattern);
        adapted.pulses = adapted.pulses.map((p) => ({
          ...p,
          intensityPercent: Math.max(15, Math.round(p.intensityPercent * 0.5)),
        }));
        // Prepend a soft alerting pulse to signal uncertainty
        adapted.pulses = [
          { intensityPercent: 20, durationMs: 40, gapMs: 80 },
          ...adapted.pulses,
        ];
        adapted.totalDurationMs += 120;
        adapted.metadata = { ...adapted.metadata, confidenceLevel: "low", confidencePercent };
        return adapted;
      }

      case "very_low": {
        // Substitute with the system uncertainty pattern
        const uncertain = getPattern("sys_uncertain");
        if (uncertain) {
          const sub = structuredClone(uncertain);
          sub.metadata = {
            ...sub.metadata,
            originalPatternId: pattern.id,
            confidenceLevel: "very_low",
            confidencePercent,
          };
          return sub;
        }
        // Fallback: suppress by returning a null-intensity version
        const suppressed = structuredClone(pattern);
        suppressed.pulses = suppressed.pulses.map((p) => ({
          ...p,
          intensityPercent: 10,
        }));
        return suppressed;
      }
    }
  }

  shouldRequireConfirmation(
    pattern: HapticPattern,
    confidencePercent: number
  ): boolean {
    const level = this.classify(confidencePercent);
    // Critical hazards should always require confirmation even if uncertain
    if (pattern.metadata?.["severity"] === "critical") return true;
    return level === "very_low";
  }
}
