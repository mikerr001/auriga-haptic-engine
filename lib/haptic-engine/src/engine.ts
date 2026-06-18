import {
  getAllPatterns,
  getPattern,
  getPatternsByCategory,
} from "./patterns.js";
import { resolveDirectionalPattern } from "./directional.js";
import { resolveHazardPattern } from "./hazard.js";
import { resolveDistancePattern } from "./distance.js";
import { resolveConfirmationPattern } from "./confirmation.js";
import { HapticQueueManager } from "./queue.js";
import { MultiHazardPrioritizer } from "./prioritizer.js";
import { WearableAbstractionLayer } from "./wearable.js";
import { ConfidenceAwareHaptics } from "./confidence.js";
import { HapticObservability } from "./observability.js";
import { HapticValidator } from "./validator.js";
import type {
  HapticPattern,
  HapticCategory,
  Direction,
  HazardSeverity,
  DistanceLevel,
  ConfirmationType,
  Urgency,
  TriggerResult,
  ValidationReport,
  ValidationConfig,
  EngineStats,
  HapticVocabulary,
  DirectionalRequest,
  HazardRequest,
  ConfirmationRequest,
  DistanceRequest,
} from "./types.js";

export class HapticEngine {
  readonly queue = new HapticQueueManager();
  readonly prioritizer = new MultiHazardPrioritizer();
  readonly wearable = new WearableAbstractionLayer();
  readonly confidence = new ConfidenceAwareHaptics();
  readonly observability = new HapticObservability();

  private readonly startedAt = Date.now();
  private validator: HapticValidator;

  constructor() {
    this.validator = new HapticValidator(this);
    this.observability.initializeDefaultResearchDebt();

    // Wire queue events into observability
    this.queue.setEventCallback(({ type, item, outcome }) => {
      this.observability.logFromQueueItem(
        item,
        type,
        outcome as Parameters<typeof this.observability.logFromQueueItem>[2]
      );
    });
  }

  // ─── Pattern Accessors ────────────────────────────────────────────────────

  getAllPatterns(category?: HapticCategory): HapticPattern[] {
    if (category) return getPatternsByCategory(category);
    return getAllPatterns();
  }

  getPatternById(id: string): HapticPattern | undefined {
    return getPattern(id);
  }

  // ─── Resolution Helpers ──────────────────────────────────────────────────

  resolveDirectional(
    direction: Direction,
    distance: DistanceLevel,
    confidencePercent: number,
    urgency: Urgency
  ): HapticPattern {
    return resolveDirectionalPattern(direction, distance, confidencePercent, urgency);
  }

  resolveHazard(
    severity: HazardSeverity,
    distance: DistanceLevel,
    confidencePercent: number
  ): HapticPattern {
    return resolveHazardPattern(severity, distance, confidencePercent);
  }

  resolveConfirmation(type: ConfirmationType): HapticPattern {
    return resolveConfirmationPattern(type);
  }

  resolveDistance(distance: DistanceLevel): HapticPattern {
    return resolveDistancePattern(distance);
  }

  // ─── Trigger Operations ──────────────────────────────────────────────────

  triggerDirectional(req: DirectionalRequest): TriggerResult {
    const rawPattern = resolveDirectionalPattern(
      req.direction,
      req.distance,
      req.confidencePercent ?? 100,
      req.urgency ?? "normal"
    );
    const pattern = this.confidence.adapt(rawPattern, req.confidencePercent ?? 100);
    return this._enqueueAndResult(pattern, req.source);
  }

  triggerHazard(req: HazardRequest): TriggerResult {
    const rawPattern = resolveHazardPattern(
      req.severity,
      req.distance,
      req.confidencePercent ?? 100
    );
    const pattern = this.confidence.adapt(rawPattern, req.confidencePercent ?? 100);
    this.prioritizer.registerHazard(pattern.id, req.severity, req.distance);
    return this._enqueueAndResult(pattern, req.source);
  }

  triggerConfirmation(req: ConfirmationRequest): TriggerResult {
    const pattern = resolveConfirmationPattern(req.type);
    return this._enqueueAndResult(pattern, req.source, 8000); // confirmations live longer
  }

  triggerDistance(req: DistanceRequest): TriggerResult {
    const pattern = resolveDistancePattern(req.distance);
    return this._enqueueAndResult(pattern, req.source);
  }

  triggerRaw(patternId: string, source: string, priority?: number, ttlMs?: number): TriggerResult {
    const base = getPattern(patternId);
    if (!base) {
      return {
        queued: false,
        queueItemId: "",
        patternId,
        patternName: "Unknown",
        priority: 0,
        outcome: "dropped_low_priority",
        message: `Pattern "${patternId}" not found in vocabulary`,
      };
    }
    const pattern = structuredClone(base);
    if (priority !== undefined) pattern.priority = priority;
    return this._enqueueAndResult(pattern, source, ttlMs);
  }

  private _enqueueAndResult(
    pattern: HapticPattern,
    source: string,
    ttlMs?: number
  ): TriggerResult {
    const item = this.queue.enqueue(pattern, source, ttlMs);
    const state = this.queue.getState();
    const isInQueue = state.items.some((i) => i.id === item.id);
    const outcome: TriggerResult["outcome"] = isInQueue
      ? "queued"
      : state.totalDropped > 0
      ? "dropped_duplicate"
      : "dropped_low_priority";

    return {
      queued: isInQueue,
      queueItemId: item.id,
      patternId: pattern.id,
      patternName: pattern.name,
      priority: pattern.priority,
      outcome,
      message: isInQueue
        ? `Enqueued "${pattern.name}" from ${source} at priority ${pattern.priority}`
        : `Dropped "${pattern.name}" — queue full or duplicate`,
    };
  }

  // ─── Validation ──────────────────────────────────────────────────────────

  async validate(config?: ValidationConfig): Promise<ValidationReport> {
    return this.validator.run(config);
  }

  // ─── Stats ────────────────────────────────────────────────────────────────

  getStats(): EngineStats {
    const state = this.queue.getState();
    const patterns = getAllPatterns();
    const total = state.totalEnqueued;
    const delivered = this.observability.getTotalDelivered();
    const deliveryRate = total > 0 ? Math.round((delivered / total) * 100) : 100;

    const byCategory: Record<string, number> = {};
    for (const p of patterns) {
      byCategory[p.category] = (byCategory[p.category] ?? 0) + 1;
    }

    return {
      totalPatternsInVocabulary: patterns.length,
      queueSize: state.size,
      totalEventsLogged: this.observability.getEvents(10000).length,
      totalDelivered: delivered,
      totalDropped: this.observability.getTotalDropped(),
      totalExpired: this.observability.getTotalExpired(),
      registeredWearables: this.wearable.getAll().length,
      deliveryRate,
      lastEventAt: this.observability.getLastEventAt(),
      uptime: Math.floor((Date.now() - this.startedAt) / 1000),
      patternsByCategory: byCategory,
    };
  }

  // ─── Vocabulary Documentation ─────────────────────────────────────────────

  getVocabulary(): HapticVocabulary {
    const patterns = getAllPatterns();
    return {
      version: "1.0.0",
      description:
        "The Auriga Haptic Language — a vibration vocabulary for communicating spatial information without speech. Designed to reduce cognitive load through simple, consistent, learnable patterns.",
      designPrinciples: [
        "Simplicity: every pattern is distinguishable by pulse count and rhythm alone",
        "Consistency: same meaning always maps to the same pattern — no context-dependent ambiguity",
        "Learnability: the vocabulary fits within working memory (< 25 patterns)",
        "Safety-first: hazard patterns always override lower-priority signals",
        "Confidence-aware: uncertain detections produce softer, modified signals",
        "Hardware-agnostic: patterns are defined as pulse sequences, not device-specific commands",
        "Cognitive load reduction: meaning should be understood without conscious deliberation",
      ],
      entries: patterns.map((p) => ({
        patternId: p.id,
        meaning: p.description,
        category: p.category,
        encoding: p.pulses
          .map((pulse) =>
            `${Math.round(pulse.intensityPercent)}% for ${pulse.durationMs}ms` +
            (pulse.gapMs > 0 ? ` + ${pulse.gapMs}ms gap` : "")
          )
          .join(" → "),
        learnability: this.learnabilityNote(p.id),
      })),
      humanValidationChecklist: [
        "Can users distinguish left (2 pulses) from slight_left (2 softer pulses) after 5 minutes of training?",
        "Can users distinguish right (3 pulses) from slight_right (3 softer pulses)?",
        "Does the critical hazard pattern (5 rapid pulses, max intensity) trigger immediate attention without thought?",
        "Is the system_ready ascending pattern recognized as positive/confirming within 3 exposures?",
        "Under dual-task conditions (walking + conversation), can users correctly identify hazard severity?",
        "Does rapid pulse frequency (near) vs slow (far) correctly convey proximity without instruction?",
        "After 1 week of use, do users retain the vocabulary without reference?",
        "Can users prevent and recover from haptic overload scenarios?",
        "Are patterns distinguishable through clothing/gloves?",
        "Is pattern learnability consistent across age groups (18-75)?",
      ],
    };
  }

  private learnabilityNote(patternId: string): string {
    const notes: Record<string, string> = {
      dir_left: "Distinctive 2-pulse rhythm; 'double tap = left' is intuitive for many users",
      dir_slight_left: "Softer version of left; requires calibration training to distinguish from dir_left",
      dir_center: "Single sustained pulse; easy to recognize as 'no change' signal",
      dir_slight_right: "3 quick soft pulses; moderate training required to distinguish from dir_right",
      dir_right: "3 firm pulses; 'triple tap = right' maps well to existing phone gesture memory",
      hazard_low: "Single brief soft pulse; low salience by design — advisory only",
      hazard_moderate: "Double medium pulses; clearly different from directional cadence",
      hazard_high: "Triple strong pulses; interrupts attentional foreground reliably",
      hazard_critical: "5 rapid max-intensity pulses; instinctively alarming — requires user testing to avoid panic",
      dist_near: "Rapid 4-pulse staccato; frequency maps naturally to proximity",
      dist_medium: "2 pulses with long gap; easy to distinguish from near/far",
      dist_far: "1 long slow pulse; intuitively 'slow = distant'",
      conf_route_accepted: "Short-long rising pattern; 'sigh of relief' pattern",
      conf_hazard_cleared: "Firm-then-soft descending; conveys 'all clear'",
      conf_place_recognized: "3 even medium pulses; neutral informational tone",
      conf_system_ready: "Ascending 3-step ramp; positive/welcoming",
      conf_calibration_complete: "Short-short-long; conventional 'done' signal",
      conf_connection_established: "2 soft pulses; gentle, non-intrusive",
      sys_attention: "Medium long-short; general alert without severity connotation",
      sys_error: "3 long heavy pulses with gaps; heavy and deliberate — hard to miss",
      sys_battery_low: "3 soft pulses with long gaps; spaced to avoid urgency confusion",
      sys_uncertain: "2 soft pulses; intentionally weak to signal unreliability",
    };
    return notes[patternId] ?? "No learnability data yet — requires user study";
  }
}

// Singleton engine instance shared across the API server process
export const hapticEngine = new HapticEngine();
