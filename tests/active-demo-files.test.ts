import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { FORMAT_PACKS } from "../src/format-packs";
import { provenanceFor } from "../src/coverage";
import { validateSource } from "../src/validation";
import manifest from "../demo-files/manifest.json";

const directory = "demo-files";
const walk = (dir: string): string[] => readdirSync(join(directory, dir), { withFileTypes: true }).flatMap(entry => {
  const relative = dir ? dir + "/" + entry.name : entry.name;
  return entry.isDirectory() ? walk(relative) : [relative];
});
const unique = (ids: readonly string[]) => [...new Set(ids)].sort();

it("contains exactly the declared active demo files", () => {
  expect(walk("").filter(p => p !== "README.md" && p !== "manifest.json").sort()).toEqual(manifest.fixtures.map(f => f.file).sort());
  expect(new Set(manifest.fixtures.map(f => f.file)).size).toBe(manifest.fixtures.length);
  expect(unique(manifest.fixtures.map(f => f.profileId))).toEqual(unique(FORMAT_PACKS.map(p => p.id)));
});

it.each(manifest.fixtures)("checks $file for its exact expected findings", fixture => {
  const pack = FORMAT_PACKS.find(p => p.id === fixture.profileId);
  expect(pack, fixture.file).toBeDefined();
  const bytes = readFileSync(join(directory, fixture.file));
  if (fixture.sourcePath) expect(bytes).toEqual(readFileSync(fixture.sourcePath));
  const run = validateSource(fixture.file, bytes.toString("utf8"), pack!);
  expect(run.executionStatus).toBe("COMPLETED");
  expect(run.overallStatus).toBe(fixture.expectedStatus);
  expect(unique(run.results.filter(r => r.outcome === "ERROR").map(r => r.ruleId))).toEqual(unique(fixture.expectedErrors));
  expect(unique(run.results.filter(r => r.outcome === "WARNING").map(r => r.ruleId))).toEqual(unique(fixture.expectedWarnings));
  if (fixture.targetRuleId) expect([...fixture.expectedErrors, ...fixture.expectedWarnings]).toContain(fixture.targetRuleId);
});

it.each(FORMAT_PACKS)("covers every executable rule for $id or explicitly verifies its unreachable failure", pack => {
  const coverage = provenanceFor(pack).coverage;
  const examples = manifest.fixtures.filter(f => f.profileId === pack.id);
  const gaps = manifest.unreachableRules.filter(g => g.profileId === pack.id);
  expect(examples.some(f => f.expectedStatus === "PASS")).toBe(true);
  expect(examples.some(f => f.expectedErrors.length > 1)).toBe(true);
  expect(examples.some(f => f.expectedErrors.length && f.expectedWarnings.length)).toBe(true);
  expect(unique([...examples.flatMap(f => f.targetRuleId ? [f.targetRuleId] : []), ...gaps.map(g => g.ruleId)])).toEqual(unique(coverage.map(r => r.id)));
  for (const rule of coverage) {
    const targets = examples.filter(f => f.targetRuleId === rule.id);
    if (gaps.some(g => g.ruleId === rule.id)) {
      expect(targets).toHaveLength(0);
      const gap = gaps.find(g => g.ruleId === rule.id)!;
      const run = validateSource(gap.file, readFileSync(join(directory, gap.file), "utf8"), pack);
      expect(run.overallStatus).toBe("FAIL");
      expect(run.checks?.find(c => c.ruleId === rule.id)?.state).toBe("not-evaluated");
    } else {
      expect(targets.some(f => (rule.severity === "WARNING" ? f.expectedWarnings : f.expectedErrors).includes(rule.id)), rule.id).toBe(true);
    }
  }
});
