import { createHash } from "node:crypto";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ALL_FORMAT_PACKS, CSV_WIRE_PACK, FORMAT_PACKS } from "../src/historical-format-packs";
import { syntheticSample } from "../src/samples";
import { validateSource } from "../src/validation";
import { validateWorkerRequest } from "../src/worker-request";
import { validationRunToCsv, validationRunToJson } from "../src/csv";

// This UTC day reproduces the accepted #65 export baseline byte for byte.
const referenceInstant = "2026-11-30T00:01:00Z";
const cases = ALL_FORMAT_PACKS.flatMap(pack => [
  { pack, profile: pack.id, sample: "pass sample", fail: false },
  { pack, profile: pack.id, sample: "fail sample", fail: true },
]);
const digest = (report: string) => createHash("sha256").update(report).digest("hex");

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(referenceInstant));
});

afterEach(() => {
  vi.useRealTimers();
});

it.each(cases)("preserves $profile exports for the $sample", ({ pack, fail }) => {
  const source = syntheticSample(pack, fail);
  const run = validateSource("sample", source, pack);
  if (FORMAT_PACKS.includes(pack)) {
    const response = validateWorkerRequest({
      type: "validate", fileName: "sample", packId: pack.id,
      bytes: new TextEncoder().encode(source).buffer,
    });
    expect(response).toEqual({ type: "complete", run });
  }
  expect(run.provenance).toBeDefined();
  const normalized = {
    ...run,
    provenance: { ...run.provenance!, buildRevision: "baseline-comparison" },
  };

  expect({
    executionStatus: run.executionStatus,
    verdict: run.verdict,
    errors: run.errorCount,
    warnings: run.warningCount,
    jsonSha256: digest(validationRunToJson(normalized)),
    csvSha256: digest(validationRunToCsv(normalized)),
  }).toMatchSnapshot();
});

it("reports the fixed UTC reference day in both CSV Wire exports", () => {
  const run = validateSource("sample", syntheticSample(CSV_WIRE_PACK, false), CSV_WIRE_PACK);
  const referenceEvidence = "UTC reference date 2026-11-30.";
  expect(validationRunToJson(run)).toContain(referenceEvidence);
  expect(validationRunToCsv(run)).toContain(referenceEvidence);
});
