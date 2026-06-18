import { randomUUID } from "crypto";
import type { QueueItem, QueueState, HapticPattern, ProcessResult } from "./types.js";

const DEFAULT_TTL_MS = 5000;
const MAX_QUEUE_SIZE = 20;

export class HapticQueueManager {
  private queue: QueueItem[] = [];
  private activeItem: QueueItem | null = null;

  private totalEnqueued = 0;
  private totalDelivered = 0;
  private totalExpired = 0;
  private totalDropped = 0;

  private onEventCallback?: (event: {
    type: string;
    item: QueueItem;
    outcome: string;
  }) => void;

  setEventCallback(
    cb: (event: { type: string; item: QueueItem; outcome: string }) => void
  ): void {
    this.onEventCallback = cb;
  }

  private emit(type: string, item: QueueItem, outcome: string): void {
    this.onEventCallback?.({ type, item, outcome });
  }

  enqueue(pattern: HapticPattern, source: string, ttlMs?: number): QueueItem {
    this.purgeExpired();

    const item: QueueItem = {
      id: randomUUID(),
      patternId: pattern.id,
      patternName: pattern.name,
      priority: pattern.priority,
      source,
      enqueuedAt: new Date(),
      expiresAt: ttlMs != null ? new Date(Date.now() + ttlMs) : new Date(Date.now() + DEFAULT_TTL_MS),
    };

    // Deduplication: drop if identical pattern from same source already queued
    const isDuplicate = this.queue.some(
      (q) => q.patternId === item.patternId && q.source === item.source
    );
    if (isDuplicate) {
      this.totalDropped++;
      this.emit("enqueue_duplicate", item, "dropped_duplicate");
      return item;
    }

    // Drop lowest-priority item if queue is full
    if (this.queue.length >= MAX_QUEUE_SIZE) {
      const lowestIdx = this.queue.reduce(
        (minIdx, q, idx, arr) => (q.priority < arr[minIdx].priority ? idx : minIdx),
        0
      );
      if (this.queue[lowestIdx].priority < item.priority) {
        const dropped = this.queue.splice(lowestIdx, 1)[0];
        this.totalDropped++;
        this.emit("queue_overflow_drop", dropped, "dropped");
      } else {
        this.totalDropped++;
        this.emit("enqueue_dropped", item, "dropped_low_priority");
        return item;
      }
    }

    // Insert sorted by priority descending
    const insertIdx = this.queue.findIndex((q) => q.priority < item.priority);
    if (insertIdx === -1) {
      this.queue.push(item);
    } else {
      this.queue.splice(insertIdx, 0, item);
    }

    this.totalEnqueued++;
    this.emit("enqueued", item, "enqueued");
    return item;
  }

  process(): ProcessResult {
    this.purgeExpired();

    if (this.queue.length === 0) {
      return { processed: false, item: null, outcome: "queue_empty", message: "Queue is empty" };
    }

    const item = this.queue.shift()!;
    this.activeItem = item;

    // Simulate delivery
    this.totalDelivered++;
    this.activeItem = null;
    this.emit("process", item, "delivered");

    return {
      processed: true,
      item,
      outcome: "delivered",
      message: `Delivered pattern "${item.patternName}" from ${item.source}`,
    };
  }

  private purgeExpired(): void {
    const now = Date.now();
    const before = this.queue.length;
    this.queue = this.queue.filter((item) => {
      if (item.expiresAt && item.expiresAt.getTime() < now) {
        this.totalExpired++;
        this.emit("expired", item, "expired");
        return false;
      }
      return true;
    });
    // Side-effect: purge count is implicit via totalExpired diff
    void before;
  }

  clear(): void {
    this.queue = [];
    this.activeItem = null;
  }

  getState(): QueueState {
    this.purgeExpired();
    return {
      items: [...this.queue],
      activeItem: this.activeItem,
      totalEnqueued: this.totalEnqueued,
      totalDelivered: this.totalDelivered,
      totalExpired: this.totalExpired,
      totalDropped: this.totalDropped,
      size: this.queue.length,
    };
  }
}
