import { ReliabilityRecord } from "./types";

const records = new Map<string, ReliabilityRecord>();

function getOrCreate(anchorId: string): ReliabilityRecord {
  if (!records.has(anchorId)) {
    records.set(anchorId, {
      anchorId,
      successCount: 0,
      failureCount: 0,
      totalLatencyMs: 0,
      callCount: 0,
    });
  }
  return records.get(anchorId)!;
}

export function recordSuccess(anchorId: string, latencyMs: number): void {
  const r = getOrCreate(anchorId);
  r.successCount++;
  r.callCount++;
  r.totalLatencyMs += latencyMs;
}

export function recordFailure(anchorId: string): void {
  const r = getOrCreate(anchorId);
  r.failureCount++;
  r.callCount++;
}

// Returns a 0–1 score: 70% weight on success rate, 30% on latency
export function getScore(anchorId: string): number {
  const r = records.get(anchorId);
  if (!r || r.callCount === 0) return 0.8; // default for unknown anchors

  const successRate = r.successCount / r.callCount;
  const avgLatencyMs = r.callCount > 0 ? r.totalLatencyMs / r.callCount : 1000;
  // Normalize latency: 0ms = 1.0, 5000ms = 0.0
  const latencyScore = Math.max(0, 1 - avgLatencyMs / 5000);

  return 0.7 * successRate + 0.3 * latencyScore;
}

export function getRecord(anchorId: string): ReliabilityRecord | undefined {
  return records.get(anchorId);
}

export function getAllRecords(): ReliabilityRecord[] {
  return Array.from(records.values());
}
