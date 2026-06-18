import { randomUUID } from "crypto";
import type { HapticEvent, EventOutcome, QueueItem, ResearchDebtItem, ResearchDebtPriority, ResearchDebtCategory } from "./types.js";

const MAX_EVENTS = 1000;

export class HapticObservability {
  private events: HapticEvent[] = [];
  private researchDebt: ResearchDebtItem[] = [];

  log(params: {
    type: string;
    patternId: string;
    patternName: string;
    source: string;
    outcome: EventOutcome;
    priority: number;
    metadata?: Record<string, unknown>;
  }): HapticEvent {
    const event: HapticEvent = {
      id: randomUUID(),
      timestamp: new Date(),
      type: params.type,
      patternId: params.patternId,
      patternName: params.patternName,
      source: params.source,
      outcome: params.outcome,
      priority: params.priority,
      metadata: params.metadata ?? {},
    };

    this.events.unshift(event);
    // Cap event log size (FIFO eviction at tail)
    if (this.events.length > MAX_EVENTS) {
      this.events.pop();
    }
    return event;
  }

  logFromQueueItem(item: QueueItem, type: string, outcome: EventOutcome): HapticEvent {
    return this.log({
      type,
      patternId: item.patternId,
      patternName: item.patternName,
      source: item.source,
      outcome,
      priority: item.priority,
      metadata: { queueItemId: item.id },
    });
  }

  getEvents(limit = 50, outcome?: EventOutcome): HapticEvent[] {
    let filtered = this.events;
    if (outcome) {
      filtered = filtered.filter((e) => e.outcome === outcome);
    }
    return filtered.slice(0, limit);
  }

  clearEvents(): void {
    this.events = [];
  }

  getTotalDelivered(): number {
    return this.events.filter((e) => e.outcome === "delivered").length;
  }

  getTotalDropped(): number {
    return this.events.filter((e) => e.outcome === "dropped").length;
  }

  getTotalExpired(): number {
    return this.events.filter((e) => e.outcome === "expired").length;
  }

  getLastEventAt(): Date | null {
    return this.events[0]?.timestamp ?? null;
  }

  // ─── Research Debt Register ────────────────────────────────────────────────

  addResearchDebt(params: {
    title: string;
    description: string;
    priority: ResearchDebtPriority;
    category: ResearchDebtCategory;
    assumptions?: string[];
  }): ResearchDebtItem {
    const item: ResearchDebtItem = {
      id: randomUUID(),
      title: params.title,
      description: params.description,
      priority: params.priority,
      category: params.category,
      assumptions: params.assumptions ?? [],
      createdAt: new Date(),
    };
    this.researchDebt.push(item);
    return item;
  }

  getResearchDebt(): ResearchDebtItem[] {
    return [...this.researchDebt].sort((a, b) => {
      const rank: Record<ResearchDebtPriority, number> = {
        critical: 4, high: 3, medium: 2, low: 1,
      };
      return rank[b.priority] - rank[a.priority];
    });
  }

  initializeDefaultResearchDebt(): void {
    const items: Array<Parameters<HapticObservability["addResearchDebt"]>[0]> = [
      {
        title: "Human perception threshold validation",
        description: "The minimum intensity thresholds (20%, 10%) defined in confidence adaptation have not been validated with real users. They are based on published haptic literature but must be tested on the Auriga target demographic.",
        priority: "high",
        category: "human_factors",
        assumptions: [
          "Users can distinguish 20% intensity from silence",
          "The uncertainty prefix pulse (40ms on / 80ms gap) is perceptible",
        ],
      },
      {
        title: "Directional haptics on single-actuator devices",
        description: "Left/right turn patterns use pulse count to distinguish direction. This assumes users can reliably count pulses at normal walking/navigation pace. Under high cognitive load this may fail.",
        priority: "high",
        category: "pattern_design",
        assumptions: [
          "Users can count 2 vs 3 pulses reliably at 80-90ms duration",
          "Pattern distinction holds in noisy/crowded environments",
        ],
      },
      {
        title: "Queue TTL tuning under high hazard rate",
        description: "Default TTL of 5000ms was chosen conservatively. Under dense hazard environments (e.g. busy urban intersections) items may expire before delivery. TTL needs empirical tuning.",
        priority: "high",
        category: "queue_management",
        assumptions: [
          "5s TTL is sufficient for most navigation decisions",
          "Expired patterns do not cause safety failures",
        ],
      },
      {
        title: "Multi-actuator haptic belt patterns",
        description: "The WearableAbstractionLayer marks directional patterns for spatial mapping when a haptic belt is registered, but the actual multi-actuator protocol is deferred to device firmware. No reference implementation exists yet.",
        priority: "medium",
        category: "wearable_support",
        assumptions: [
          "Belt firmware can interpret spatial mapping metadata",
          "Multi-actuator timing is synchronized by the device",
        ],
      },
      {
        title: "Overload tolerance in adversarial environments",
        description: "The queue cap (20 items) may be too low for complex multi-hazard scenarios. The drop policy (lowest priority dropped) has not been tested under sustained adversarial load.",
        priority: "medium",
        category: "performance",
        assumptions: [
          "20-item queue cap prevents memory exhaustion",
          "Lowest-priority drop is always the safest eviction strategy",
        ],
      },
      {
        title: "Pattern memorability for novice users",
        description: "Patterns are designed to be learnable but no user study has validated the learning curve. Distinct patterns for slight_left vs left vs slight_right vs right may require training before becoming intuitive.",
        priority: "high",
        category: "human_factors",
        assumptions: [
          "Users will receive an onboarding calibration session",
          "Pattern vocabulary of ~20 items is within working memory limits",
        ],
      },
      {
        title: "Critical hazard override safety analysis",
        description: "Critical hazards override all other patterns. If a critical hazard is detected erroneously (false positive), the override may distract users during an otherwise safe maneuver. Need formal safety analysis.",
        priority: "critical",
        category: "safety",
        assumptions: [
          "Critical hazard false positive rate is below 1% from upstream engines",
          "Distraction from false critical override does not cause falls or collisions",
        ],
      },
    ];

    for (const item of items) {
      this.addResearchDebt(item);
    }
  }
}
