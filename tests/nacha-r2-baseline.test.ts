import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import origination from "../demo-files/nacha/manifest.json";
import expanded from "../demo-files/nacha-expanded/manifest.json";
import candidates from "../demo-files/ach-candidates/manifest.json";
import mixed from "../demo-files/mixed-findings/manifest.json";
import { NACHA_ORIGINATION_R2_RULE_IDS } from "../src/parsers/nacha";
import { ORIGINATION_R2_PACK } from "../src/format-packs";
import { validationRunToCsv, validationRunToJson } from "../src/csv";
import { validateSource } from "../src/validation";

it("preserves the R2 JSON and CSV reports for the retained synthetic fixture kits", () => {
  const fixtures = [
    ...origination.fixtures.map(({ file }) => ["nacha", file] as const),
    ...expanded.fixtures.map(({ file }) => ["nacha-expanded", file] as const),
    ...candidates.filter(({ profileId }) => profileId === ORIGINATION_R2_PACK.id)
      .map(({ name }) => ["ach-candidates", name] as const),
    ...mixed.fixtures.filter(({ profileId }) => profileId === ORIGINATION_R2_PACK.id)
      .map(({ file }) => ["mixed-findings", file] as const),
  ];
  const json = createHash("sha256");
  const csv = createHash("sha256");
  const negativeFindings = new Set<string>();
  const statuses = new Map<string, number>();
  for (const [directory, name] of fixtures) {
    const source = readFileSync(`demo-files/${directory}/${name}`, "utf8");
    const run = validateSource(name, source, ORIGINATION_R2_PACK);
    statuses.set(run.overallStatus, (statuses.get(run.overallStatus) ?? 0) + 1);
    for (const result of run.results) if (result.outcome !== "PASS") negativeFindings.add(result.ruleId);
    const buildRevision = run.provenance!.buildRevision;
    json.update(validationRunToJson(run).replaceAll(buildRevision, "baseline-comparison"));
    csv.update(validationRunToCsv(run).replaceAll(buildRevision, "baseline-comparison"));
  }

  // Descriptor SEC errors are covered by the focused R2 parser tests.
  expect(NACHA_ORIGINATION_R2_RULE_IDS.filter(id => !negativeFindings.has(id))).toEqual(["nacha.batch-number", "nacha.description-sec"]);

  // R2 revision 2.3 export baseline for the retained fixtures.
  // Normalize the source-dependent build revision. All other export bytes are pinned.
  expect(Object.fromEntries(statuses)).toEqual({ PASS: 106, FAIL: 124, PASS_WITH_WARNINGS: 4, UNSUPPORTED: 3 });
  expect(json.digest("hex"), "JSON report bytes").toBe("bfbcb9c0ee25bf2d655006903e8372a2a62e38583c321af2c58a2cd32b3f60d8");
  expect(csv.digest("hex"), "CSV report bytes").toBe("da4c60afb476423c551de47799c4e1b01518338c6ec29ea72fc9798cf8fcdc67");
});
