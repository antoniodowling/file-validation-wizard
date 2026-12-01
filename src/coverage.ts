import { csvWireCoverageFor, CSV_WIRE_REVISION, CSV_WIRE_GUIDE, CSV_WIRE_EXCLUSIONS } from "./csv-wire-coverage";
import { ackCoverageFor, ACK_RULESET_REVISION, ACK_GUIDE_REVISION, ACK_EXCLUSIONS } from "./ack-coverage";
import { bai2CoverageFor, BAI2_REVISION, BAI2_GUIDE, BAI2_EXCLUSIONS } from "./bai2-coverage";
import { controlTotalCoverageFor, CONTROL_TOTAL_REVISION, CONTROL_TOTAL_GUIDE, CONTROL_TOTAL_EXCLUSIONS } from "./control-total-coverage";
import { nachaReturnsCoverageFor, NACHA_RETURNS_RULESET_REVISION, NACHA_RETURNS_GUIDE_REVISION, NACHA_RETURNS_EXCLUSIONS } from "./nacha-returns-coverage";
import { NACHA_ORIGINATION_METADATA, reportProvenance, standardCoverageFor } from "./coverage-report";
import type { CoverageRule, FormatPack, RunProvenance } from "./types";
export { EDI_RULESET_REVISION, EXCLUSIONS, ISO_RULESET_REVISION, RULESET_REVISION } from "./coverage-report";

export function coverageFor(pack: FormatPack): readonly CoverageRule[] {
  if (pack.parserKind === "CSV_WIRE") return csvWireCoverageFor(pack);
  if (pack.parserKind === "BAI2") return bai2CoverageFor(pack);
  if (pack.parserKind === "NACHA_RETURN_FIXED") return nachaReturnsCoverageFor(pack);
  if (pack.parserKind === "ACH_CONTROL_FIXED") return controlTotalCoverageFor(pack);
  if (pack.parserKind === "HUNTINGTON_ACK") return [...ackCoverageFor(pack), ...pack.rules.map(rule => ({ id: rule.id, description: rule.description, ruleClass: "flat-file-structure" as const, severity: "ERROR" as const, applicability: "Selected ACK candidate.", prerequisite: "Trusted ACK syntax context", reference: "docs/HUNTINGTON_ACK_CANDIDATE.md", evidence: "tests/huntington-ack.test.ts" }))];
  return standardCoverageFor(pack);
}

export function provenanceFor(pack: FormatPack): RunProvenance {
  const profileMetadata: Partial<Record<string, readonly [string, string, readonly string[]]>> = {
    "CSV_WIRE": [CSV_WIRE_REVISION, CSV_WIRE_GUIDE, CSV_WIRE_EXCLUSIONS],
    "BAI2": [BAI2_REVISION, BAI2_GUIDE, BAI2_EXCLUSIONS],
    "NACHA_FIXED": NACHA_ORIGINATION_METADATA,
    "NACHA_RETURN_FIXED": [NACHA_RETURNS_RULESET_REVISION, NACHA_RETURNS_GUIDE_REVISION, NACHA_RETURNS_EXCLUSIONS],
    "ACH_CONTROL_FIXED": [CONTROL_TOTAL_REVISION, CONTROL_TOTAL_GUIDE, CONTROL_TOTAL_EXCLUSIONS],
    "HUNTINGTON_ACK": [ACK_RULESET_REVISION, ACK_GUIDE_REVISION, ACK_EXCLUSIONS],
  };
  const metadata = profileMetadata[pack.id] ?? profileMetadata[pack.parserKind];
  return reportProvenance(pack, coverageFor(pack), metadata);
}
