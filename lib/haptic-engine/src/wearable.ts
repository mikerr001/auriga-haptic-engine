import { randomUUID } from "crypto";
import type { WearableDevice, WearableType, HapticPattern, HapticPulse } from "./types.js";

/**
 * Wearable Abstraction Layer.
 *
 * Hardware-independent interface for delivering haptic patterns to
 * registered devices. Each device type can have different capabilities:
 *   - smartphone: single actuator, intensity control
 *   - smartwatch: single actuator, intensity control, directional (crown)
 *   - haptic_belt: multi-actuator array, directional
 *   - wrist_band: single actuator
 *   - custom: configurable capabilities
 *
 * Future extensibility: add adapters per device type without changing the
 * engine core.
 */
export class WearableAbstractionLayer {
  private devices = new Map<string, WearableDevice>();

  register(
    name: string,
    type: WearableType,
    capabilities: string[] = []
  ): WearableDevice {
    const defaults = this.defaultCapabilities(type);
    const device: WearableDevice = {
      id: randomUUID(),
      name,
      type,
      capabilities: [...new Set([...defaults, ...capabilities])],
      registeredAt: new Date(),
      active: true,
    };
    this.devices.set(device.id, device);
    return device;
  }

  remove(deviceId: string): boolean {
    return this.devices.delete(deviceId);
  }

  getAll(): WearableDevice[] {
    return Array.from(this.devices.values());
  }

  getById(deviceId: string): WearableDevice | undefined {
    return this.devices.get(deviceId);
  }

  /**
   * Adapt a pattern for a specific device, respecting its capabilities.
   * Returns the adapted pattern (may be modified clone).
   */
  adapt(pattern: HapticPattern, deviceId: string): HapticPattern {
    const device = this.devices.get(deviceId);
    if (!device) return pattern;

    const adapted = structuredClone(pattern);

    // Devices without intensity control receive binary (on/off) pulses
    if (!device.capabilities.includes("intensity_control")) {
      adapted.pulses = adapted.pulses.map((p: HapticPulse) => ({
        ...p,
        intensityPercent: p.intensityPercent > 0 ? 100 : 0,
      }));
    }

    // Haptic belts can use multiple actuators for directional cues
    if (
      device.type === "haptic_belt" &&
      device.capabilities.includes("multi_actuator") &&
      pattern.category === "directional"
    ) {
      // Mark pattern as needing spatial mapping (handled by device firmware)
      adapted.metadata = { ...adapted.metadata, spatialMapping: true };
    }

    return adapted;
  }

  private defaultCapabilities(type: WearableType): string[] {
    switch (type) {
      case "smartphone":
        return ["intensity_control"];
      case "smartwatch":
        return ["intensity_control", "directional_crown"];
      case "haptic_belt":
        return ["multi_actuator", "directional", "intensity_control"];
      case "wrist_band":
        return [];
      case "custom":
        return [];
    }
  }
}
