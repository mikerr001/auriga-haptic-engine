import type { ConfirmationType, HapticPattern } from "./types.js";
import { getPattern } from "./patterns.js";

const CONFIRMATION_PATTERN_MAP: Record<ConfirmationType, string> = {
  route_accepted: "conf_route_accepted",
  hazard_cleared: "conf_hazard_cleared",
  place_recognized: "conf_place_recognized",
  system_ready: "conf_system_ready",
  calibration_complete: "conf_calibration_complete",
  connection_established: "conf_connection_established",
};

export function resolveConfirmationPattern(type: ConfirmationType): HapticPattern {
  const patternId = CONFIRMATION_PATTERN_MAP[type];
  const base = getPattern(patternId);
  if (!base) throw new Error(`Unknown confirmation pattern for type: ${type}`);
  return structuredClone(base);
}
