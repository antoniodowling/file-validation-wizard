// Coverage of archival profiles is for regression comparisons and offline tooling.
import { csvWireCoverageFor, CSV_WIRE_REVISION, CSV_WIRE_GUIDE, CSV_WIRE_EXCLUSIONS } from "./csv-wire-coverage";
import { ackCoverageFor, ACK_RULESET_REVISION, ACK_GUIDE_REVISION, ACK_EXCLUSIONS } from "./ack-coverage";
import { bai2CoverageFor, BAI2_REVISION, BAI2_GUIDE, BAI2_EXCLUSIONS } from "./bai2-coverage";
import { controlTotalCoverageFor, CONTROL_TOTAL_REVISION, CONTROL_TOTAL_GUIDE, CONTROL_TOTAL_EXCLUSIONS } from "./control-total-coverage";
import { nachaReturnsCoverageFor, NACHA_RETURNS_RULESET_REVISION, NACHA_RETURNS_GUIDE_REVISION, NACHA_RETURNS_EXCLUSIONS } from "./nacha-returns-coverage";
import { EXCLUSIONS, ISO_RULESET_REVISION, RULESET_REVISION, NACHA_ORIGINATION_METADATA, reportProvenance, demoCoverageFor, isoCoverageFor } from "./coverage-report";
import { originationR2CoverageFor } from "./nacha-origination-r2-coverage";
import type { CoverageMetadata } from "./coverage-report";
import type { CoverageRule, FormatPack, RunProvenance } from "./types";
export { EXCLUSIONS, ISO_RULESET_REVISION, RULESET_REVISION } from "./coverage-report";

export const EDI_RULESET_REVISION = "2.1.0";
const ediRules = ["fixed-header", "final-termination", "envelope-nesting", "interchange-envelope", "group-count", "functional-group-envelope", "transaction-count", "transaction-set-envelope", "transaction-set-code", "version", "control-numbers", "segment-count", "payment-remittance"];
const ediDescriptions: Record<string, readonly [string, string]> = {
  "edi.fixed-header": ["ISA fixed separator positions and distinct delimiters; standalone 005010 admits one-character CR/LF segment terminators.", "UTF-8 decoded source admitted"],
  "edi.final-termination": ["Final segment terminator present; trailing space/CR/LF presentation characters cannot consume the selected terminator.", "edi.fixed-header"],
  "edi.envelope-nesting": ["One interchange; nonempty groups and transactions; every data segment owned by a transaction.", "edi.final-termination"],
  "edi.interchange-envelope": ["16 ISA fields and 2 IEA fields.", "edi.envelope-nesting"],
  "edi.group-count": ["IEA01 reconciles to actual groups.", "edi.envelope-nesting"],
  "edi.functional-group-envelope": ["Each GS has at least 8 fields and GE has 2 fields.", "edi.envelope-nesting"],
  "edi.transaction-count": ["Each GE01 reconciles to transactions in that group.", "edi.envelope-nesting"],
  "edi.transaction-set-envelope": ["Each ST has at least 2 fields and SE has 2 fields.", "edi.envelope-nesting"],
  "edi.transaction-set-code": ["Every ST01 is 820.", "edi.envelope-nesting"],
  "edi.version": ["004010/005010 ISA12 and every GS08 match selected DEMO identifiers; 008030 is unqualified and cannot receive version PASS. ST03 remains excluded.", "edi.envelope-nesting"],
  "edi.control-numbers": ["Populated ISA13/IEA02, GS06/GE02, ST02/SE02 match within their own envelopes.", "edi.envelope-nesting"],
  "edi.segment-count": ["Each SE01 equals segments in its own ST–SE transaction.", "edi.envelope-nesting"],
  "edi.payment-remittance": ["DEMO expectation: exactly one BPR inside each transaction; no full 820 content validation.", "edi.envelope-nesting"],
};

export function coverageFor(pack: FormatPack): readonly CoverageRule[] {
  if (pack.parserKind === "CSV_WIRE") return csvWireCoverageFor(pack);
  if (pack.parserKind === "BAI2") return bai2CoverageFor(pack);
  if (pack.parserKind === "NACHA_RETURN_FIXED") return nachaReturnsCoverageFor(pack);
  if (pack.parserKind === "ACH_CONTROL_FIXED") return controlTotalCoverageFor(pack);
  if (pack.parserKind === "HUNTINGTON_ACK") return [...ackCoverageFor(pack), ...pack.rules.map(rule => ({ id: rule.id, description: rule.description, ruleClass: "flat-file-structure" as const, severity: "ERROR" as const, applicability: "Selected ACK candidate.", prerequisite: "Trusted ACK syntax context", reference: "docs/HUNTINGTON_ACK_CANDIDATE.md", evidence: "tests/huntington-ack.test.ts" }))];
  if (pack.parserKind === "NACHA_FIXED") return originationR2CoverageFor(pack);
  if (pack.parserKind === "ISO_XML") return isoCoverageFor(pack);
  return demoCoverageFor(pack, ediRules.map(id => `edi.${id}`), ediDescriptions);
}

export function provenanceFor(pack: FormatPack): RunProvenance {
  const profileMetadata: Partial<Record<string, CoverageMetadata>> = {
    "CSV_WIRE": [CSV_WIRE_REVISION, CSV_WIRE_GUIDE, CSV_WIRE_EXCLUSIONS],
    "BAI2": [BAI2_REVISION, BAI2_GUIDE, BAI2_EXCLUSIONS],
    "NACHA_FIXED": NACHA_ORIGINATION_METADATA,
    "NACHA_RETURN_FIXED": [NACHA_RETURNS_RULESET_REVISION, NACHA_RETURNS_GUIDE_REVISION, NACHA_RETURNS_EXCLUSIONS],
    "ACH_CONTROL_FIXED": [CONTROL_TOTAL_REVISION, CONTROL_TOTAL_GUIDE, CONTROL_TOTAL_EXCLUSIONS],
    "HUNTINGTON_ACK": [ACK_RULESET_REVISION, ACK_GUIDE_REVISION, ACK_EXCLUSIONS],
  };
  const metadata = profileMetadata[pack.id] ?? profileMetadata[pack.parserKind];
  const revision = pack.parserKind === "ISO_XML" ? ISO_RULESET_REVISION : pack.parserKind === "EDI_X12" ? EDI_RULESET_REVISION : RULESET_REVISION;
  return reportProvenance(pack, coverageFor(pack), metadata ?? [revision, "not supplied / not evaluated", EXCLUSIONS]);
}
