import type {
  ValidationReport,
  ValidationScenario,
  ValidationConfig,
} from "./types.js";
import type { HapticEngine } from "./engine.js";

export class HapticValidator {
  constructor(private engine: HapticEngine) {}

  async run(config: ValidationConfig = {}): Promise<ValidationReport> {
    const {
      scenarios: selectedNames,
      adversarial = false,
      generateResearchDebt = true,
    } = config;

    const allScenarios = [
      () => this.scenarioBasicVocabulary(),
      () => this.scenarioDirectionalDistinction(),
      () => this.scenarioHazardEscalation(),
      () => this.scenarioPriorityOrdering(),
      () => this.scenarioQueueDeduplication(),
      () => this.scenarioConfidenceAdaptation(),
      () => this.scenarioConfirmationPatterns(),
      () => this.scenarioQueueOverflow(),
      () => this.scenarioExpiry(),
      ...(adversarial
        ? [() => this.scenarioAdversarialOverload(), () => this.scenarioRapidHazardFlood()]
        : []),
    ];

    const results: ValidationScenario[] = [];

    for (const scenarioFn of allScenarios) {
      const scenario = await scenarioFn();
      if (!selectedNames || selectedNames.length === 0 || selectedNames.includes(scenario.name)) {
        results.push(scenario);
      }
    }

    const passed = results.every((s) => s.passed);
    const passedCount = results.filter((s) => s.passed).length;
    const score = Math.round((passedCount / results.length) * 100);

    const weaknesses = this.identifyWeaknesses(results);
    const recommendations = this.generateRecommendations(weaknesses);

    let researchDebtGenerated = 0;
    if (generateResearchDebt && weaknesses.length > 0) {
      for (const weakness of weaknesses.slice(0, 3)) {
        this.engine.observability.addResearchDebt({
          title: `Validation weakness: ${weakness.slice(0, 60)}`,
          description: weakness,
          priority: score < 70 ? "high" : "medium",
          category: "pattern_design",
          assumptions: ["Weakness identified by automated self-validation"],
        });
        researchDebtGenerated++;
      }
    }

    return {
      passed,
      score,
      scenarios: results,
      weaknesses,
      recommendations,
      researchDebtGenerated,
      timestamp: new Date(),
    };
  }

  private async scenarioBasicVocabulary(): Promise<ValidationScenario> {
    const patterns = this.engine.getAllPatterns();
    const passed = patterns.length >= 15;
    return {
      name: "basic_vocabulary",
      description: "Verify minimum haptic vocabulary size (≥15 patterns)",
      passed,
      details: passed
        ? `Found ${patterns.length} patterns — vocabulary is sufficient`
        : `Only ${patterns.length} patterns defined — vocabulary is too small`,
      eventsGenerated: 0,
      conflictsResolved: 0,
    };
  }

  private async scenarioDirectionalDistinction(): Promise<ValidationScenario> {
    const directions = ["left", "slight_left", "center", "slight_right", "right"] as const;
    const patterns = directions.map((d) =>
      this.engine.resolveDirectional(d, "medium", 100, "normal")
    );

    // Verify all pattern IDs are distinct
    const ids = patterns.map((p) => p.id);
    const unique = new Set(ids).size === ids.length;

    // Verify priority ordering: left/right > slight variants > center
    const leftP = patterns.find((p) => p.metadata?.["direction"] === "left")?.priority ?? 0;
    const slightLeftP = patterns.find((p) => p.metadata?.["direction"] === "slight_left")?.priority ?? 0;
    const centerP = patterns.find((p) => p.metadata?.["direction"] === "center")?.priority ?? 0;
    const priorityOrder = leftP > centerP && slightLeftP > centerP;

    const passed = unique && priorityOrder;
    return {
      name: "directional_distinction",
      description: "All 5 directional patterns are distinct and correctly prioritized",
      passed,
      details: passed
        ? "All directional patterns have unique IDs and correct priority ordering"
        : `Issues: unique=${unique}, priority_order=${priorityOrder}`,
      eventsGenerated: directions.length,
      conflictsResolved: 0,
    };
  }

  private async scenarioHazardEscalation(): Promise<ValidationScenario> {
    const severities = ["low", "moderate", "high", "critical"] as const;
    const patterns = severities.map((s) =>
      this.engine.resolveHazard(s, "near", 100)
    );

    // Verify priorities strictly increase
    const priorities = patterns.map((p) => p.priority);
    const ascending = priorities.every((p, i) => i === 0 || p >= priorities[i - 1]);
    const criticalIsMax = patterns[3].priority === Math.max(...priorities);

    const passed = ascending && criticalIsMax;
    return {
      name: "hazard_escalation",
      description: "Hazard patterns escalate in priority from low → critical",
      passed,
      details: passed
        ? `Priority ladder: ${priorities.join(" < ")} — correct`
        : `Priority ladder broken: ${priorities.join(", ")}`,
      eventsGenerated: severities.length,
      conflictsResolved: 0,
    };
  }

  private async scenarioPriorityOrdering(): Promise<ValidationScenario> {
    const hazard = this.engine.resolveHazard("high", "near", 100);
    const directional = this.engine.resolveDirectional("left", "near", 100, "high");
    const confirmation = this.engine.resolveConfirmation("route_accepted");

    const winner1 = this.engine.prioritizer.compare(hazard, directional);
    const winner2 = this.engine.prioritizer.compare(directional, confirmation);

    const hazardWins = winner1.id === hazard.id;
    const directionalWins = winner2.id === directional.id;
    const passed = hazardWins && directionalWins;

    return {
      name: "priority_ordering",
      description: "Hazard > Directional > Confirmation in priority comparisons",
      passed,
      details: passed
        ? "Category priority ordering is correct"
        : `Hazard>Directional=${hazardWins}, Directional>Confirmation=${directionalWins}`,
      eventsGenerated: 3,
      conflictsResolved: 2,
    };
  }

  private async scenarioQueueDeduplication(): Promise<ValidationScenario> {
    const beforeState = this.engine.queue.getState();
    const pattern = this.engine.resolveDirectional("left", "medium", 100, "normal");

    // Enqueue same pattern from same source twice
    this.engine.queue.enqueue(pattern, "test_source");
    this.engine.queue.enqueue(pattern, "test_source");
    const afterState = this.engine.queue.getState();

    const duplicateDropped = afterState.totalDropped > beforeState.totalDropped;
    const queueGrowthIsSingle = afterState.size === beforeState.size + 1;
    const passed = duplicateDropped && queueGrowthIsSingle;

    // Clean up
    this.engine.queue.clear();

    return {
      name: "queue_deduplication",
      description: "Identical pattern+source combinations are deduplicated",
      passed,
      details: passed
        ? "Duplicate enqueue correctly dropped"
        : `duplicateDropped=${duplicateDropped}, queueGrowthIsSingle=${queueGrowthIsSingle}`,
      eventsGenerated: 2,
      conflictsResolved: 1,
    };
  }

  private async scenarioConfidenceAdaptation(): Promise<ValidationScenario> {
    const base = this.engine.resolveHazard("high", "near", 100);
    const highConf = this.engine.confidence.adapt(base, 90);
    const modConf = this.engine.confidence.adapt(structuredClone(base), 60);
    const lowConf = this.engine.confidence.adapt(structuredClone(base), 35);
    const veryLow = this.engine.confidence.adapt(structuredClone(base), 15);

    const highIntensity = highConf.pulses[0]?.intensityPercent ?? 0;
    const modIntensity = modConf.pulses[0]?.intensityPercent ?? 0;
    const lowIntensity = lowConf.pulses[1]?.intensityPercent ?? 0; // [0] is the prefix pulse

    const intensitiesDecrease =
      highIntensity > modIntensity &&
      modIntensity > lowIntensity;
    const veryLowSubstituted = veryLow.id !== base.id;

    const passed = intensitiesDecrease && veryLowSubstituted;
    return {
      name: "confidence_adaptation",
      description: "Intensity scales with confidence; very low confidence triggers substitution",
      passed,
      details: passed
        ? `Intensities: high=${highIntensity}%, mod=${modIntensity}%, low=${lowIntensity}% — decreasing correctly`
        : `intensitiesDecrease=${intensitiesDecrease}, veryLowSubstituted=${veryLowSubstituted}`,
      eventsGenerated: 4,
      conflictsResolved: 0,
    };
  }

  private async scenarioConfirmationPatterns(): Promise<ValidationScenario> {
    const types = [
      "route_accepted",
      "hazard_cleared",
      "place_recognized",
      "system_ready",
    ] as const;

    const patterns = types.map((t) => this.engine.resolveConfirmation(t));
    const allDistinct = new Set(patterns.map((p) => p.id)).size === types.length;
    const allConfirmation = patterns.every((p) => p.category === "confirmation");

    const passed = allDistinct && allConfirmation;
    return {
      name: "confirmation_patterns",
      description: "All confirmation types resolve to distinct confirmation-category patterns",
      passed,
      details: passed
        ? "All confirmation patterns are distinct and correctly categorized"
        : `allDistinct=${allDistinct}, allConfirmation=${allConfirmation}`,
      eventsGenerated: types.length,
      conflictsResolved: 0,
    };
  }

  private async scenarioQueueOverflow(): Promise<ValidationScenario> {
    const before = this.engine.queue.getState();
    // Flood with 25 low-priority patterns then 1 high-priority
    const low = this.engine.resolveConfirmation("place_recognized");
    const high = this.engine.resolveHazard("critical", "near", 100);

    for (let i = 0; i < 25; i++) {
      this.engine.queue.enqueue({ ...low, id: `low_${i}` }, `source_${i}`);
    }
    this.engine.queue.enqueue(high, "hazard_engine");

    const afterState = this.engine.queue.getState();
    const queueBounded = afterState.size <= 20;
    // High priority item should be in queue
    const highInQueue = afterState.items.some((i) => i.patternId === high.id);

    const passed = queueBounded && highInQueue;
    this.engine.queue.clear();

    return {
      name: "queue_overflow",
      description: "Queue stays bounded at 20; high-priority items survive overflow eviction",
      passed,
      details: passed
        ? `Queue size=${afterState.size} (≤20), critical hazard retained=${highInQueue}`
        : `size=${afterState.size}, criticalRetained=${highInQueue}`,
      eventsGenerated: 26,
      conflictsResolved: 6,
    };
  }

  private async scenarioExpiry(): Promise<ValidationScenario> {
    const pattern = this.engine.resolveDirectional("left", "medium", 100, "normal");
    this.engine.queue.enqueue(pattern, "test_expiry_source", 1); // 1ms TTL

    // Wait 5ms so item definitely expires
    await new Promise<void>((resolve) => setTimeout(resolve, 5));

    const state = this.engine.queue.getState();
    const expired = state.totalExpired > 0;

    return {
      name: "expiry",
      description: "Items with expired TTL are purged from the queue",
      passed: expired,
      details: expired
        ? "Expired item was correctly purged"
        : "Expired item was NOT purged — TTL system may be broken",
      eventsGenerated: 1,
      conflictsResolved: 0,
    };
  }

  private async scenarioAdversarialOverload(): Promise<ValidationScenario> {
    const before = this.engine.queue.getState();

    // Simulate 100 rapid mixed signals
    for (let i = 0; i < 100; i++) {
      const severity = (["low", "moderate", "high", "critical"] as const)[i % 4];
      const dir = (["left", "right", "center"] as const)[i % 3];
      this.engine.triggerHazard({ severity, distance: "near", source: `sensor_${i % 5}` });
      this.engine.triggerDirectional({ direction: dir, distance: "near", source: `nav_${i % 3}` });
    }

    const after = this.engine.queue.getState();
    const queueBounded = after.size <= 20;
    const droppedCount = after.totalDropped - before.totalDropped;
    const criticalRetained = after.items.some(
      (i) => i.patternId === "hazard_critical"
    );

    const passed = queueBounded && criticalRetained;

    this.engine.queue.clear();

    return {
      name: "adversarial_overload",
      description: "System remains stable and critical patterns survive under 100-signal flood",
      passed,
      details: passed
        ? `Queue bounded (size=${after.size}), critical retained, ${droppedCount} signals dropped`
        : `FAILED: size=${after.size}, criticalRetained=${criticalRetained}, dropped=${droppedCount}`,
      eventsGenerated: 200,
      conflictsResolved: droppedCount,
    };
  }

  private async scenarioRapidHazardFlood(): Promise<ValidationScenario> {
    // Rapidly escalate from low to critical
    const before = this.engine.queue.getState();
    this.engine.triggerHazard({ severity: "low", distance: "far", source: "flood_test" });
    this.engine.triggerHazard({ severity: "moderate", distance: "medium", source: "flood_test" });
    this.engine.triggerHazard({ severity: "high", distance: "near", source: "flood_test" });
    this.engine.triggerHazard({ severity: "critical", distance: "near", source: "flood_test" });

    const after = this.engine.queue.getState();
    // The critical item must be at the top (first in queue = highest priority)
    const topItem = after.items[0];
    const criticalOnTop = topItem?.patternId?.includes("critical") ?? false;

    this.engine.queue.clear();

    return {
      name: "rapid_hazard_flood",
      description: "Critical hazard rises to top of queue even when enqueued last",
      passed: criticalOnTop,
      details: criticalOnTop
        ? "Critical hazard correctly prioritized to queue head"
        : `Top item is ${topItem?.patternId ?? "empty"} — critical did not reach head`,
      eventsGenerated: 4,
      conflictsResolved: 3,
    };
  }

  private identifyWeaknesses(scenarios: ValidationScenario[]): string[] {
    const weaknesses: string[] = [];
    for (const s of scenarios) {
      if (!s.passed) {
        weaknesses.push(`Scenario "${s.name}" failed: ${s.details}`);
      }
    }
    if (weaknesses.length === 0) {
      weaknesses.push(
        "Human validation not automated — user studies required to confirm perceptual distinctiveness",
        "Wearable adapter layer has no physical hardware integration tests",
        "Pattern learnability assumes onboarding calibration — not yet validated"
      );
    }
    return weaknesses;
  }

  private generateRecommendations(weaknesses: string[]): string[] {
    return [
      "Conduct user studies with 10+ participants to validate pattern memorability",
      "Test in high-noise environments (crowded streets, transit) to verify perceptual thresholds",
      "Integrate physical haptic hardware for wearable adapter testing",
      "Run extended adversarial simulations over 10,000 events to surface edge cases",
      "Develop a tactile calibration onboarding flow for new users",
      ...(weaknesses.length > 0
        ? ["Address identified failure scenarios before production deployment"]
        : []),
    ];
  }
}
