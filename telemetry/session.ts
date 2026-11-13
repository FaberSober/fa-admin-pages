import { FaUtils } from '@fa/ui';

export function createTelemetrySessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    return FaUtils.uuid();
  }
  return `telemetry-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
