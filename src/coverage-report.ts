import { originationR2CoverageFor, NACHA_ORIGINATION_R2_REVISION, NACHA_ORIGINATION_R2_GUIDE, NACHA_ORIGINATION_R2_EXCLUSIONS } from "./nacha-origination-r2-coverage";
import type { CoverageRule, FormatPack, RunProvenance } from "./types";

export const RULESET_REVISION = "2.0.0";
export const ISO_RULESET_REVISION = "2.2.0";
export const EXCLUSIONS = Object.freeze([
  "DEMO checks only. No bank acceptance, funds availability, authorization, fraud approval, or execution guarantee.",
  "No complete ISO schema validation or Huntington implementation-guide validation.",
  "No historical or cross-session duplicate detection; no external account or payment verification.",
  "X12 implementation-guide/ST03 requirements and complete 820 content are not evaluated.",
]);
const xmlRules = ["safe-declarations", "well-formed", "document-root", "namespace-version", "message-container", "group-header", "message-id", "payment-information", "transaction-count-type"];

const isoDescriptions: Record<string, readonly [string, string]> = {
  "iso.safe-declarations": ["No actual DTD or custom entity declaration; comment/CDATA/PI text is inert.", "UTF-8 decoded source admitted"],
  "iso.well-formed": ["XML 1.0 document syntax, exactly one root, legal characters and namespace bindings.", "iso.safe-declarations"],
  "iso.document-root": ["The single document element has local name Document.", "iso.well-formed"],
  "iso.namespace-version": ["Document expanded namespace equals the exact selected version; no auto-switch or conformance claim.", "iso.document-root"],
  "iso.message-container": ["Exactly one selected message container in the selected namespace.", "iso.namespace-version"],
  "iso.group-header": ["Exactly one direct GrpHdr in the selected namespace.", "iso.message-container"],
  "iso.message-id": ["Exactly one nonblank scalar MsgId element; attributes do not satisfy this check.", "iso.group-header"],
  "iso.transaction-count-type": ["Exactly one scalar NbOfTxs containing 1 to 15 digits without application trimming; no reconciliation claim.", "iso.group-header"],
  "iso.payment-information": ["At least one direct PmtInf in the selected namespace.", "iso.message-container"],
};
const demoDescriptions: Record<string, readonly [string, string]> = {
  "demo.xml-declaration": ["Advisory: actual parser-observed XML declaration, not a processing instruction.", "Trusted format context"],
  "demo.non-empty-source": ["The admitted source contains non-whitespace text.", "Trusted format context"],
};

export const NACHA_ORIGINATION_METADATA = [
  NACHA_ORIGINATION_R2_REVISION,
  NACHA_ORIGINATION_R2_GUIDE,
  NACHA_ORIGINATION_R2_EXCLUSIONS,
] as const;

export type CoverageMetadata = readonly [revision: string, guide: string, exclusions: readonly string[]];

export function isoCoverageFor(pack: FormatPack): readonly CoverageRule[] {
  return demoCoverageFor(pack, xmlRules.map(id => `iso.${id}`), isoDescriptions);
}

export function demoCoverageFor(
  pack: FormatPack,
  ruleIds: readonly string[],
  descriptions: Record<string, readonly [string, string]>,
): readonly CoverageRule[] {
  const xml = pack.parserKind === "ISO_XML";
  return [...ruleIds, ...pack.rules.map(r => r.id)].map(id => ({
    id, description: descriptions[id]?.[0] ?? demoDescriptions[id]?.[0] ?? pack.rules.find(r => r.id === id)?.description ?? id,
    ruleClass: id === "iso.well-formed" ? "xml-syntax" : id === "iso.safe-declarations" ? "tool-policy" : id.startsWith("demo.") ? "advisory" : "demo-structure",
    severity: id === "demo.xml-declaration" ? "WARNING" : "ERROR",
    applicability: `Selected profile ${pack.id}, message version ${pack.version}; repeated envelopes evaluated individually where present.`,
    prerequisite: descriptions[id]?.[1] ?? demoDescriptions[id]?.[1] ?? "Trusted format context",
    reference: ["iso.transaction-count-type", "demo.xml-declaration"].includes(id) ? "docs/ISO_RULE_CORRECTIONS.md — exact-type qualification and parser declaration evidence" : id.startsWith("edi.") ? "docs/EDI_SOURCE_SCOPE.md; X12 RFI 1648 and RFI 2207 (5010); no bank-acceptance claim" : id === "iso.well-formed" ? "https://www.w3.org/TR/2008/REC-xml-20081126/; https://www.w3.org/TR/2009/REC-xml-names-20091208/" : "docs/IMPLEMENTATION_EVIDENCE.md — DEMO ruleset 2; no bank-specification claim",
    evidence: `${xml ? "" : "tests/edi-integrity.test.ts; "}tests/hardening.test.ts; tests/validation.test.ts; synthetic structural evidence, not independently approved payment conformance`,
  }));
}

export function isoProvenanceFor(pack: FormatPack): RunProvenance {
  return reportProvenance(pack, isoCoverageFor(pack), [ISO_RULESET_REVISION, "not supplied / not evaluated", EXCLUSIONS]);
}

export function originationProvenanceFor(pack: FormatPack): RunProvenance {
  return reportProvenance(pack, originationR2CoverageFor(pack), NACHA_ORIGINATION_METADATA);
}

export function reportProvenance(
  pack: FormatPack, coverage: readonly CoverageRule[], metadata: CoverageMetadata,
): RunProvenance {
  const [revision, guide, exclusions] = metadata;
  return Object.freeze({ schemaVersion: "4", profileId: pack.id, messageVersion: pack.version ?? "unavailable",
    implementationGuideRevision: guide, mode: pack.mode,
    rulesetRevision: revision, coverageRevision: `${pack.id}@${revision}/report-4`,
    buildRevision: typeof __BUILD_REVISION__ === "string" ? __BUILD_REVISION__ : "source-development",
    coverage, exclusions });
}
declare const __BUILD_REVISION__: string;
