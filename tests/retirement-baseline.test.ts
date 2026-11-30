import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { ALL_FORMAT_PACKS } from "../src/format-packs";
import { syntheticSample } from "../src/samples";
import { validateSource } from "../src/validation";
import { validationRunToCsv, validationRunToJson } from "../src/csv";

it("preserves baseline JSON and CSV for every profile's synthetic samples", () => {
  const hash = createHash("sha256");
  for (const pack of ALL_FORMAT_PACKS) {
    for (const fail of [false, true]) {
      const run = validateSource("sample", syntheticSample(pack, fail), pack);
      for (const report of [validationRunToJson(run), validationRunToCsv(run)]) {
        hash.update(report.replaceAll(run.provenance!.buildRevision, "baseline-comparison"));
      }
    }
  }
  expect(hash.digest("hex")).toMatchInlineSnapshot(`"a868edb8cff1afbe433f60d05384f8176dc919e1b23ec07354aa1a52faf9deae"`);
});
