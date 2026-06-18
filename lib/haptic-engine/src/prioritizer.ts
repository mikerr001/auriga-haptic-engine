import type { HapticPattern, HazardSeverity } from "./types.js";

/**
 * Multi-Hazard Prioritization Engine.
 *
 * Safety-first logic: critical hazards always override everything.
 * When multiple hazards compete, the highest severity + closest distance wins.
 */
export class MultiHazardPrioritizer {
  private pendingHazards: Array<{
    patternId: string;
    severity: HazardSeverity;
    distance: string;
    timestamp: Date;
  }> = [];

  private readonly SEVERITY_RANK: Record<HazardSeverity, number> = {
    low: 1,
    moderate: 2,
    high: 3,
    critical: 4,
  };

  private readonly DISTANCE_RANK: Record<string, number> = {
    near: 3,
    medium: 2,
    far: 1,
  };

  registerHazard(patternId: string, severity: HazardSeverity, distance: string): void {
    // Remove stale entries for the same severity-class
    this.pendingHazards = this.pendingHazards.filter(
      (h) => h.severity !== severity || h.distance !== distance
    );
    this.pendingHazards.push({ patternId, severity, distance, timestamp: new Date() });
  }

  clearHazard(severity: HazardSeverity): void {
    this.pendingHazards = this.pendingHazards.filter((h) => h.severity !== severity);
  }

  clearAll(): void {
    this.pendingHazards = [];
  }

  /**
   * Determine which pattern to deliver based on priority ranking.
   * Returns the highest-ranked pattern ID, or null if no active hazards.
   */
  getHighestPriorityHazard(): string | null {
    if (this.pendingHazards.length === 0) return null;

    const sorted = [...this.pendingHazards].sort((a, b) => {
      const sevDiff =
        this.SEVERITY_RANK[b.severity] - this.SEVERITY_RANK[a.severity];
      if (sevDiff !== 0) return sevDiff;
      return (
        (this.DISTANCE_RANK[b.distance] ?? 1) -
        (this.DISTANCE_RANK[a.distance] ?? 1)
      );
    });

    return sorted[0].patternId;
  }

  /**
   * Compare two patterns; return the one that should be delivered.
   * Critical hazards always win over everything.
   * Higher priority number always wins.
   */
  compare(a: HapticPattern, b: HapticPattern): HapticPattern {
    // Safety-first: critical hazard beats all
    if (a.category === "hazard" && a.metadata?.["severity"] === "critical") return a;
    if (b.category === "hazard" && b.metadata?.["severity"] === "critical") return b;

    // Hazard always beats directional which beats confirmation
    const categoryRank: Record<string, number> = {
      hazard: 5,
      directional: 4,
      distance: 3,
      system: 3,
      confirmation: 2,
    };
    const catDiff =
      (categoryRank[a.category] ?? 0) - (categoryRank[b.category] ?? 0);
    if (catDiff !== 0) return catDiff > 0 ? a : b;

    return a.priority >= b.priority ? a : b;
  }

  getPendingHazardCount(): number {
    return this.pendingHazards.length;
  }
}
