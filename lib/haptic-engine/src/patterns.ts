import type { HapticPattern, HapticCategory } from "./types.js";

const p = (intensityPercent: number, durationMs: number, gapMs: number) => ({
  intensityPercent,
  durationMs,
  gapMs,
});

function totalDuration(pulses: { durationMs: number; gapMs: number }[]): number {
  return pulses.reduce((sum, p) => sum + p.durationMs + p.gapMs, 0);
}

export const HAPTIC_PATTERNS: HapticPattern[] = [
  // ─── DIRECTIONAL ────────────────────────────────────────────────────────────
  {
    id: "dir_left",
    name: "Turn Left",
    description: "Sharp left turn instruction",
    category: "directional",
    pulses: [p(90, 150, 60), p(90, 150, 0)],
    totalDurationMs: totalDuration([p(90, 150, 60), p(90, 150, 0)]),
    priority: 60,
    metadata: { direction: "left" },
  },
  {
    id: "dir_slight_left",
    name: "Slight Left",
    description: "Gentle bear left",
    category: "directional",
    pulses: [p(60, 80, 80), p(60, 80, 0)],
    totalDurationMs: totalDuration([p(60, 80, 80), p(60, 80, 0)]),
    priority: 55,
    metadata: { direction: "slight_left" },
  },
  {
    id: "dir_center",
    name: "Straight Ahead",
    description: "Continue forward, no deviation required",
    category: "directional",
    pulses: [p(50, 200, 0)],
    totalDurationMs: 200,
    priority: 40,
    metadata: { direction: "center" },
  },
  {
    id: "dir_slight_right",
    name: "Slight Right",
    description: "Gentle bear right",
    category: "directional",
    pulses: [p(60, 80, 40), p(60, 80, 40), p(60, 80, 0)],
    totalDurationMs: totalDuration([p(60, 80, 40), p(60, 80, 40), p(60, 80, 0)]),
    priority: 55,
    metadata: { direction: "slight_right" },
  },
  {
    id: "dir_right",
    name: "Turn Right",
    description: "Sharp right turn instruction",
    category: "directional",
    pulses: [p(90, 80, 40), p(90, 80, 40), p(90, 80, 0)],
    totalDurationMs: totalDuration([p(90, 80, 40), p(90, 80, 40), p(90, 80, 0)]),
    priority: 60,
    metadata: { direction: "right" },
  },

  // ─── HAZARD ─────────────────────────────────────────────────────────────────
  {
    id: "hazard_low",
    name: "Low Hazard",
    description: "Mild hazard nearby — awareness advisory",
    category: "hazard",
    pulses: [p(40, 60, 200)],
    totalDurationMs: 260,
    priority: 50,
    metadata: { severity: "low" },
  },
  {
    id: "hazard_moderate",
    name: "Moderate Hazard",
    description: "Moderate hazard — caution required",
    category: "hazard",
    pulses: [p(65, 80, 100), p(65, 80, 0)],
    totalDurationMs: totalDuration([p(65, 80, 100), p(65, 80, 0)]),
    priority: 70,
    metadata: { severity: "moderate" },
  },
  {
    id: "hazard_high",
    name: "High Hazard",
    description: "High hazard — immediate attention required",
    category: "hazard",
    pulses: [p(85, 100, 80), p(85, 100, 80), p(85, 100, 0)],
    totalDurationMs: totalDuration([p(85, 100, 80), p(85, 100, 80), p(85, 100, 0)]),
    priority: 85,
    metadata: { severity: "high" },
  },
  {
    id: "hazard_critical",
    name: "Critical Hazard",
    description: "Critical hazard — stop or take evasive action NOW",
    category: "hazard",
    pulses: [
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 0),
    ],
    totalDurationMs: totalDuration([
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 50),
      p(100, 100, 0),
    ]),
    priority: 100,
    metadata: { severity: "critical" },
  },

  // ─── DISTANCE ───────────────────────────────────────────────────────────────
  {
    id: "dist_near",
    name: "Near",
    description: "Object or waypoint is very close (< 3 m)",
    category: "distance",
    pulses: [p(70, 40, 40), p(70, 40, 40), p(70, 40, 40), p(70, 40, 0)],
    totalDurationMs: totalDuration([p(70, 40, 40), p(70, 40, 40), p(70, 40, 40), p(70, 40, 0)]),
    priority: 45,
    metadata: { distance: "near" },
  },
  {
    id: "dist_medium",
    name: "Medium Distance",
    description: "Object or waypoint at medium distance (3–15 m)",
    category: "distance",
    pulses: [p(60, 80, 200), p(60, 80, 0)],
    totalDurationMs: totalDuration([p(60, 80, 200), p(60, 80, 0)]),
    priority: 35,
    metadata: { distance: "medium" },
  },
  {
    id: "dist_far",
    name: "Far",
    description: "Object or waypoint is far (> 15 m)",
    category: "distance",
    pulses: [p(50, 150, 0)],
    totalDurationMs: 150,
    priority: 25,
    metadata: { distance: "far" },
  },

  // ─── CONFIRMATION ───────────────────────────────────────────────────────────
  {
    id: "conf_route_accepted",
    name: "Route Accepted",
    description: "Navigation route has been confirmed",
    category: "confirmation",
    pulses: [p(55, 80, 60), p(80, 180, 0)],
    totalDurationMs: totalDuration([p(55, 80, 60), p(80, 180, 0)]),
    priority: 30,
    metadata: { type: "route_accepted" },
  },
  {
    id: "conf_hazard_cleared",
    name: "Hazard Cleared",
    description: "Previously flagged hazard is no longer detected",
    category: "confirmation",
    pulses: [p(70, 60, 40), p(50, 40, 0)],
    totalDurationMs: totalDuration([p(70, 60, 40), p(50, 40, 0)]),
    priority: 30,
    metadata: { type: "hazard_cleared" },
  },
  {
    id: "conf_place_recognized",
    name: "Place Recognized",
    description: "A known landmark or saved place has been identified",
    category: "confirmation",
    pulses: [p(60, 50, 50), p(60, 50, 50), p(60, 50, 0)],
    totalDurationMs: totalDuration([p(60, 50, 50), p(60, 50, 50), p(60, 50, 0)]),
    priority: 20,
    metadata: { type: "place_recognized" },
  },
  {
    id: "conf_system_ready",
    name: "System Ready",
    description: "Auriga system is initialized and operational",
    category: "confirmation",
    pulses: [p(40, 60, 40), p(55, 80, 40), p(70, 120, 0)],
    totalDurationMs: totalDuration([p(40, 60, 40), p(55, 80, 40), p(70, 120, 0)]),
    priority: 20,
    metadata: { type: "system_ready" },
  },
  {
    id: "conf_calibration_complete",
    name: "Calibration Complete",
    description: "Device calibration has finished successfully",
    category: "confirmation",
    pulses: [p(60, 40, 30), p(60, 40, 30), p(80, 100, 0)],
    totalDurationMs: totalDuration([p(60, 40, 30), p(60, 40, 30), p(80, 100, 0)]),
    priority: 15,
    metadata: { type: "calibration_complete" },
  },
  {
    id: "conf_connection_established",
    name: "Connection Established",
    description: "Wearable device connected",
    category: "confirmation",
    pulses: [p(50, 60, 40), p(50, 60, 0)],
    totalDurationMs: totalDuration([p(50, 60, 40), p(50, 60, 0)]),
    priority: 15,
    metadata: { type: "connection_established" },
  },

  // ─── SYSTEM ──────────────────────────────────────────────────────────────────
  {
    id: "sys_attention",
    name: "Attention",
    description: "General attention signal",
    category: "system",
    pulses: [p(70, 100, 60), p(70, 50, 0)],
    totalDurationMs: totalDuration([p(70, 100, 60), p(70, 50, 0)]),
    priority: 40,
    metadata: {},
  },
  {
    id: "sys_error",
    name: "System Error",
    description: "Error state or unrecoverable failure",
    category: "system",
    pulses: [p(90, 200, 100), p(90, 200, 100), p(90, 200, 0)],
    totalDurationMs: totalDuration([p(90, 200, 100), p(90, 200, 100), p(90, 200, 0)]),
    priority: 90,
    metadata: {},
  },
  {
    id: "sys_battery_low",
    name: "Battery Low",
    description: "Device battery critically low",
    category: "system",
    pulses: [p(50, 50, 300), p(50, 50, 300), p(50, 50, 0)],
    totalDurationMs: totalDuration([p(50, 50, 300), p(50, 50, 300), p(50, 50, 0)]),
    priority: 45,
    metadata: {},
  },
  {
    id: "sys_uncertain",
    name: "Uncertain Detection",
    description: "Signal is present but confidence is low — reduced intensity advisory",
    category: "system",
    pulses: [p(25, 80, 120), p(25, 80, 0)],
    totalDurationMs: totalDuration([p(25, 80, 120), p(25, 80, 0)]),
    priority: 20,
    metadata: {},
  },
];

export const patternMap = new Map<string, HapticPattern>(
  HAPTIC_PATTERNS.map((p) => [p.id, p])
);

export function getPattern(id: string): HapticPattern | undefined {
  return patternMap.get(id);
}

export function getPatternsByCategory(category: HapticCategory): HapticPattern[] {
  return HAPTIC_PATTERNS.filter((p) => p.category === category);
}

export function getAllPatterns(): HapticPattern[] {
  return [...HAPTIC_PATTERNS];
}
