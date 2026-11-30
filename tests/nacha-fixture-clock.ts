import { afterEach, beforeEach, vi } from "vitest";

// Synthetic ACH fixtures use October 14 as their reference settlement date.
beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-10-14T12:00:00Z"));
});
afterEach(() => vi.useRealTimers());
