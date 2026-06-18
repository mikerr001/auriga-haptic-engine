import { Router } from "express";
import { hapticEngine } from "@workspace/haptic-engine";
import type {
  DirectionalRequest,
  HazardRequest,
  ConfirmationRequest,
  DistanceRequest,
} from "@workspace/haptic-engine";

const router = Router();

// ─── Patterns ──────────────────────────────────────────────────────────────

router.get("/haptic/patterns", (req, res) => {
  const category = req.query["category"] as string | undefined;
  const validCategories = ["directional", "hazard", "distance", "confirmation", "system"];
  if (category && !validCategories.includes(category)) {
    res.status(400).json({ error: `Invalid category. Must be one of: ${validCategories.join(", ")}` });
    return;
  }
  const patterns = hapticEngine.getAllPatterns(category as Parameters<typeof hapticEngine.getAllPatterns>[0]);
  res.json(patterns);
});

router.get("/haptic/patterns/:patternId", (req, res) => {
  const pattern = hapticEngine.getPatternById(req.params.patternId!);
  if (!pattern) {
    res.status(404).json({ error: `Pattern "${req.params.patternId}" not found` });
    return;
  }
  res.json(pattern);
});

router.get("/haptic/vocabulary", (_req, res) => {
  res.json(hapticEngine.getVocabulary());
});

// ─── Triggers ──────────────────────────────────────────────────────────────

router.post("/haptic/trigger/directional", (req, res) => {
  const body = req.body as DirectionalRequest;
  if (!body.direction || !body.distance || !body.source) {
    res.status(400).json({ error: "direction, distance, and source are required" });
    return;
  }
  const result = hapticEngine.triggerDirectional(body);
  res.json(result);
});

router.post("/haptic/trigger/hazard", (req, res) => {
  const body = req.body as HazardRequest;
  if (!body.severity || !body.distance || !body.source) {
    res.status(400).json({ error: "severity, distance, and source are required" });
    return;
  }
  const result = hapticEngine.triggerHazard(body);
  res.json(result);
});

router.post("/haptic/trigger/confirmation", (req, res) => {
  const body = req.body as ConfirmationRequest;
  if (!body.type || !body.source) {
    res.status(400).json({ error: "type and source are required" });
    return;
  }
  const result = hapticEngine.triggerConfirmation(body);
  res.json(result);
});

router.post("/haptic/trigger/distance", (req, res) => {
  const body = req.body as DistanceRequest;
  if (!body.distance || !body.source) {
    res.status(400).json({ error: "distance and source are required" });
    return;
  }
  const result = hapticEngine.triggerDistance(body);
  res.json(result);
});

router.post("/haptic/trigger/raw", (req, res) => {
  const { patternId, source, priority, ttlMs } = req.body as {
    patternId: string;
    source: string;
    priority?: number;
    ttlMs?: number;
  };
  if (!patternId || !source) {
    res.status(400).json({ error: "patternId and source are required" });
    return;
  }
  const result = hapticEngine.triggerRaw(patternId, source, priority, ttlMs);
  res.json(result);
});

// ─── Queue ─────────────────────────────────────────────────────────────────

router.get("/haptic/queue", (_req, res) => {
  res.json(hapticEngine.queue.getState());
});

router.delete("/haptic/queue", (_req, res) => {
  hapticEngine.queue.clear();
  res.json(hapticEngine.queue.getState());
});

router.post("/haptic/queue/process", (_req, res) => {
  const result = hapticEngine.queue.process();
  res.json(result);
});

// ─── Events ────────────────────────────────────────────────────────────────

router.get("/haptic/events", (req, res) => {
  const limit = Math.min(500, parseInt(req.query["limit"] as string ?? "50", 10));
  const outcome = req.query["outcome"] as string | undefined;
  const validOutcomes = ["delivered", "expired", "dropped", "overridden", "enqueued"];
  if (outcome && !validOutcomes.includes(outcome)) {
    res.status(400).json({ error: `Invalid outcome filter` });
    return;
  }
  const events = hapticEngine.observability.getEvents(
    limit,
    outcome as Parameters<typeof hapticEngine.observability.getEvents>[1]
  );
  res.json(events);
});

router.delete("/haptic/events/clear", (_req, res) => {
  hapticEngine.observability.clearEvents();
  res.json({ success: true, message: "Event log cleared" });
});

// ─── Validation ────────────────────────────────────────────────────────────

router.post("/haptic/validate", async (req, res) => {
  try {
    const config = req.body ?? {};
    const report = await hapticEngine.validate(config);
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: "Validation failed", details: String(err) });
  }
});

router.get("/haptic/research-debt", (_req, res) => {
  res.json(hapticEngine.observability.getResearchDebt());
});

// ─── Wearables ─────────────────────────────────────────────────────────────

router.get("/haptic/wearables", (_req, res) => {
  res.json(hapticEngine.wearable.getAll());
});

router.post("/haptic/wearables", (req, res) => {
  const { name, type, capabilities } = req.body as {
    name: string;
    type: string;
    capabilities?: string[];
  };
  if (!name || !type) {
    res.status(400).json({ error: "name and type are required" });
    return;
  }
  const validTypes = ["smartphone", "smartwatch", "haptic_belt", "wrist_band", "custom"];
  if (!validTypes.includes(type)) {
    res.status(400).json({ error: `Invalid type. Must be one of: ${validTypes.join(", ")}` });
    return;
  }
  const device = hapticEngine.wearable.register(
    name,
    type as Parameters<typeof hapticEngine.wearable.register>[1],
    capabilities ?? []
  );
  res.status(201).json(device);
});

router.delete("/haptic/wearables/:deviceId", (req, res) => {
  const removed = hapticEngine.wearable.remove(req.params.deviceId!);
  if (!removed) {
    res.status(404).json({ error: "Device not found" });
    return;
  }
  res.json({ success: true, message: "Device removed" });
});

// ─── Stats ─────────────────────────────────────────────────────────────────

router.get("/haptic/stats", (_req, res) => {
  res.json(hapticEngine.getStats());
});

export default router;
