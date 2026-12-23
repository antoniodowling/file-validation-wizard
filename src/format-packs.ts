import type { FormatPack, ReleaseApproval, ValidationContext, ValidationRule } from "./types";

export const noApprovals: ReleaseApproval = Object.freeze({
  product: false,
  sc: false,
  ft: false,
  rulesApproved: false,
  fixturesApproved: false,
});

const PAIN_001_GUIDE_URL = "https://developer.huntington.com/enterprisepayments/docs/iso-pain001";
const NACHA_GUIDE_URL = "https://developer.huntington.com/enterprisepayments/docs/nacha";

// Historic DEMO fixtures share these rule definitions. Preserve their semantics
// when revising the active V3 rule list.
export const nonEmptyRule: ValidationRule = Object.freeze({
  id: "demo.non-empty-source",
  description: "The selected file contains data.",
  field: "File content",
  defaultLocator: "file",
  evaluate: (context: ValidationContext) => ({
    outcome: context.source.trim().length > 0 ? "PASS" as const : "ERROR" as const,
    message:
      context.source.trim().length > 0
        ? "The selected file contains data."
        : "The selected file is empty.",
  }),
});

export const xmlDeclarationRule: ValidationRule = Object.freeze({
  id: "demo.xml-declaration",
  description: "An XML declaration is present.",
  field: "XML declaration",
  defaultLocator: "document",
  evaluate: (context: ValidationContext) => ({
    outcome: context.xml?.hasDeclaration === true ? "PASS" as const : "WARNING" as const,
    message: context.xml?.hasDeclaration === true
      ? "An XML declaration is present."
      : "Add an XML declaration to make the document encoding explicit.",
  }),
});

export const PAIN_001_V3_PACK: FormatPack = Object.freeze({
  id: "pain-001-03",
  family: "PAIN.001",
  label: "ISO 20022 PAIN.001 — Customer Credit Transfer Initiation",
  version: "pain.001.001.03",
  parserKind: "ISO_XML",
  extensions: Object.freeze([".xml"]),
  guideUrl: PAIN_001_GUIDE_URL,
  enabled: true,
  mode: "DEMO",
  identifiers: Object.freeze({
    kind: "ISO_XML",
    namespace: "urn:iso:std:iso:20022:tech:xsd:pain.001.001.03",
    messageContainer: "CstmrCdtTrfInitn",
  }),
  approval: noApprovals,
  rules: Object.freeze([nonEmptyRule, xmlDeclarationRule]),
});

export const ORIGINATION_R2_PACK: FormatPack = Object.freeze({
  id: "nacha-origination-expanded-public-2026-r2",
  family: "NACHA",
  label: "NACHA / ACH — expanded entries and declared healthcare (2026 r2 candidate)",
  version: "origination-expanded-public-2026-r2",
  parserKind: "NACHA_FIXED",
  extensions: Object.freeze([".ach", ".txt"]),
  guideUrl: NACHA_GUIDE_URL,
  enabled: true,
  mode: "CANDIDATE",
  identifiers: Object.freeze({
    kind: "NACHA_FIXED",
    profile: "origination-expanded-public-2026-r2",
    secCodes: Object.freeze(["CCD", "PPD", "CTX", "WEB", "TEL"]),
  }),
  approval: noApprovals,
  rules: Object.freeze([Object.freeze({
    id: "nacha.non-empty-source",
    description: "The selected ACH file contains records.",
    field: "File content",
    defaultLocator: "file",
    evaluate: (context: ValidationContext) => ({
      outcome: context.source.length > 0 ? "PASS" as const : "ERROR" as const,
      message: context.source.length > 0 ? "The ACH file contains records." : "The ACH file is empty.",
    }),
  })]),
});

// The Wizard and worker resolve requests exclusively through these two profiles.
export const FORMAT_PACKS: readonly FormatPack[] = Object.freeze([PAIN_001_V3_PACK, ORIGINATION_R2_PACK]);

export function formatPackReleaseErrors(pack: FormatPack): readonly string[] {
  if (!pack.enabled) return [];

  const errors: string[] = [];
  if (!pack.version?.trim()) errors.push("exact version");
  if (!pack.identifiers) errors.push("version identifiers");
  if (pack.rules.length === 0) errors.push("validation rules");
  if (pack.identifiers && pack.identifiers.kind !== pack.parserKind) {
    errors.push("parser/version identifier agreement");
  }
  if (pack.mode === "CANDIDATE" && !pack.guideUrl?.trim()) errors.push("source guide URL");
  if (pack.mode === "PRODUCTION") {
    if (!pack.releaseEvidence || Object.values(pack.releaseEvidence).some(value => !value.trim())) errors.push("revision-bound specification/ruleset/fixture/acceptance evidence");
    if (!pack.guideUrl?.trim()) errors.push("approved guide URL");
    if (!pack.approval.rulesApproved) errors.push("rules approval");
    if (!pack.approval.fixturesApproved) errors.push("fixture approval");
    if (!pack.approval.product) errors.push("Product sign-off");
    if (!pack.approval.sc) errors.push("SC sign-off");
    if (!pack.approval.ft) errors.push("FT sign-off");
  } else if (Object.values(pack.approval).some(Boolean)) {
    errors.push(`${pack.mode.toLowerCase()} profile must not claim release approval`);
  }
  return errors;
}

export function assertFormatPackRegistry(packs: readonly FormatPack[]): void {
  const ids = new Set<string>();
  for (const pack of packs) {
    if (ids.has(pack.id)) throw new Error(`Duplicate format-pack ID: ${pack.id}`);
    ids.add(pack.id);
    const errors = formatPackReleaseErrors(pack);
    if (errors.length > 0) {
      throw new Error(`Enabled format pack ${pack.id} is incomplete: ${errors.join(", ")}`);
    }
  }
}

assertFormatPackRegistry(FORMAT_PACKS);

export const enabledFormatPacks = (): readonly FormatPack[] =>
  FORMAT_PACKS.filter((pack) => pack.enabled && formatPackReleaseErrors(pack).length === 0);

export function findEnabledFormatPack(id: string): FormatPack | undefined {
  return enabledFormatPacks().find((pack) => pack.id === id);
}
