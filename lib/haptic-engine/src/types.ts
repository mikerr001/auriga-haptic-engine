export type HapticCategory = "directional" | "hazard" | "distance" | "confirmation" | "system";
export type Direction = "left" | "slight_left" | "center" | "slight_right" | "right";
export type HazardSeverity = "low" | "moderate" | "high" | "critical";
export type DistanceLevel = "near" | "medium" | "far";
export type ConfirmationType =
  | "route_accepted"
  | "hazard_cleared"
  | "place_recognized"
  | "system_ready"
  | "calibration_complete"
  | "connection_established";

export type Urgency = "low" | "normal" | "high";
export type WearableType = "smartphone" | "smartwatch" | "haptic_belt" | "wrist_band" | "custom";
export type EventOutcome = "delivered" | "expired" | "dropped" | "overridden" | "enqueued";
export type ResearchDebtPriority = "low" | "medium" | "high" | "critical";
export type ResearchDebtCategory =
  | "pattern_design"
  | "queue_management"
  | "wearable_support"
  | "human_factors"
  | "safety"
  | "performance";

export interface HapticPulse {
  intensityPercent: number;
  durationMs: number;
  gapMs: number;
}

export interface HapticPattern {
  id: string;
  name: string;
  description: string;
  category: HapticCategory;
  pulses: HapticPulse[];
  totalDurationMs: number;
  priority: number;
  metadata?: Record<string, unknown>;
}

export interface QueueItem {
  id: string;
  patternId: string;
  patternName: string;
  priority: number;
  source: string;
  enqueuedAt: Date;
  expiresAt: Date | null;
}

export interface QueueState {
  items: QueueItem[];
  activeItem: QueueItem | null;
  totalEnqueued: number;
  totalDelivered: number;
  totalExpired: number;
  totalDropped: number;
  size: number;
}

export interface HapticEvent {
  id: string;
  timestamp: Date;
  type: string;
  patternId: string;
  patternName: string;
  source: string;
  outcome: EventOutcome;
  priority: number;
  metadata: Record<string, unknown>;
}

export interface WearableDevice {
  id: string;
  name: string;
  type: WearableType;
  capabilities: string[];
  registeredAt: Date;
  active: boolean;
}

export interface ValidationScenario {
  name: string;
  description: string;
  passed: boolean;
  details: string;
  eventsGenerated: number;
  conflictsResolved: number;
}

export interface ValidationReport {
  passed: boolean;
  score: number;
  scenarios: ValidationScenario[];
  weaknesses: string[];
  recommendations: string[];
  researchDebtGenerated: number;
  timestamp: Date;
}

export interface ValidationConfig {
  scenarios?: string[];
  adversarial?: boolean;
  generateResearchDebt?: boolean;
}

export interface ResearchDebtItem {
  id: string;
  title: string;
  description: string;
  priority: ResearchDebtPriority;
  category: ResearchDebtCategory;
  assumptions: string[];
  createdAt: Date;
}

export interface TriggerResult {
  queued: boolean;
  queueItemId: string;
  patternId: string;
  patternName: string;
  priority: number;
  outcome: "queued" | "delivered" | "dropped_low_priority" | "dropped_duplicate";
  message: string;
}

export interface ProcessResult {
  processed: boolean;
  item: QueueItem | null;
  outcome: "delivered" | "expired" | "queue_empty";
  message: string;
}

export interface EngineStats {
  totalPatternsInVocabulary: number;
  queueSize: number;
  totalEventsLogged: number;
  totalDelivered: number;
  totalDropped: number;
  totalExpired: number;
  registeredWearables: number;
  deliveryRate: number;
  lastEventAt: Date | null;
  uptime: number;
  patternsByCategory: Record<string, number>;
}

export interface HapticLanguageEntry {
  patternId: string;
  meaning: string;
  category: string;
  encoding: string;
  learnability: string;
}

export interface HapticVocabulary {
  version: string;
  description: string;
  designPrinciples: string[];
  entries: HapticLanguageEntry[];
  humanValidationChecklist: string[];
}

export interface DirectionalRequest {
  direction: Direction;
  distance: DistanceLevel;
  confidencePercent?: number;
  source: string;
  urgency?: Urgency;
}

export interface HazardRequest {
  severity: HazardSeverity;
  distance: DistanceLevel;
  confidencePercent?: number;
  source: string;
  hazardType?: string | null;
}

export interface ConfirmationRequest {
  type: ConfirmationType;
  source: string;
}

export interface DistanceRequest {
  distance: DistanceLevel;
  source: string;
  context?: string | null;
}
