// Offline fixture, coverage and regression catalog. Never import from a browser entry point.
import type { FormatPack } from "./types";
import { FORMAT_PACKS, PAIN_001_V3_PACK, ORIGINATION_R2_PACK, noApprovals, nonEmptyRule, xmlDeclarationRule } from "./format-packs";

export * from "./format-packs";

const PAIN_001_GUIDE_URL = PAIN_001_V3_PACK.guideUrl;
const PAIN_008_GUIDE_URL = "https://developer.huntington.com/enterprisepayments/docs/iso-pain008";
const EDI_820_GUIDE_URL = "https://developer.huntington.com/enterprisepayments/docs/edi-820";

const isoPack = (
  id: string,
  family: "PAIN.001" | "PAIN.008",
  version: string,
  container: "CstmrCdtTrfInitn" | "CstmrDrctDbtInitn",
): FormatPack =>
  Object.freeze({
    id,
    family,
    label:
      family === "PAIN.001"
        ? "ISO 20022 PAIN.001 — Customer Credit Transfer Initiation"
        : "ISO 20022 PAIN.008 — Customer Direct Debit Initiation",
    version,
    parserKind: "ISO_XML",
    extensions: Object.freeze([".xml"]),
    guideUrl: family === "PAIN.001" ? PAIN_001_GUIDE_URL : PAIN_008_GUIDE_URL,
    enabled: true,
    mode: "DEMO",
    identifiers: Object.freeze({
      kind: "ISO_XML",
      namespace: `urn:iso:std:iso:20022:tech:xsd:${version}`,
      messageContainer: container,
    }),
    approval: noApprovals,
    rules: Object.freeze([nonEmptyRule, xmlDeclarationRule]),
  });

const ediPack = (version: "004010" | "005010" | "008030"): FormatPack =>
  Object.freeze({
    id: `edi-820-${version}`,
    family: "EDI 820",
    label: "ASC X12 EDI 820 — Payment Order / Remittance Advice",
    version,
    parserKind: "EDI_X12",
    extensions: Object.freeze([".edi", ".x12", ".820", ".txt"]),
    guideUrl: EDI_820_GUIDE_URL,
    enabled: true,
    mode: "DEMO",
    identifiers: Object.freeze({
      kind: "EDI_X12",
      ...(version === "008030"
        ? { unqualifiedReason: "The 008030 interchange/group version relationship is unqualified. Exact X12 release/control artifacts and an applicable trading-partner guide are required; no validity verdict is available." }
        : { isa12: version === "004010" ? "00401" : "00501" }),
      gs08: version,
    }),
    approval: noApprovals,
    rules: Object.freeze([nonEmptyRule]),
  });

const LEGACY_FORMAT_PACKS: readonly FormatPack[] = Object.freeze([
  PAIN_001_V3_PACK,
  isoPack("pain-001-09", "PAIN.001", "pain.001.001.09", "CstmrCdtTrfInitn"),
  isoPack("pain-001-13", "PAIN.001", "pain.001.001.13", "CstmrCdtTrfInitn"),
  isoPack("pain-008-02", "PAIN.008", "pain.008.001.02", "CstmrDrctDbtInitn"),
  isoPack("pain-008-08", "PAIN.008", "pain.008.001.08", "CstmrDrctDbtInitn"),
  isoPack("pain-008-12", "PAIN.008", "pain.008.001.12", "CstmrDrctDbtInitn"),
  ediPack("004010"),
  ediPack("005010"),
  ediPack("008030"),
]);

const flatCandidate = (id: string, family: FormatPack["family"], version: string, identifiers: NonNullable<FormatPack["identifiers"]>, guideUrl: string): FormatPack => Object.freeze({
  id, family, label: family, version, parserKind: identifiers.kind, identifiers,
  extensions: Object.freeze(family === "NACHA Returns" ? [".ach", ".txt"] : [".txt"]),
  guideUrl, enabled: true, mode: "CANDIDATE", approval: noApprovals,
  rules: Object.freeze([Object.freeze({ ...nonEmptyRule, id: `${id}.non-empty-source` })]),
});
export const RETURNS_PACK = flatCandidate("nacha-returns-network-public-2026-r1", "NACHA Returns", "returns-network-public-2026-r1",
  Object.freeze({ kind: "NACHA_RETURN_FIXED", profile: "returns-network-public-2026-r1", secCodes: Object.freeze(["CCD", "PPD", "CTX", "WEB", "TEL", "COR"]) }), "https://developer.huntington.com/enterprisepayments/docs/nacha-returns");
export const CONTROL_TOTAL_PACK = flatCandidate("huntington-control-total-public-2026-r1", "Huntington Control Totals", "control-total-public-2026-r1",
  Object.freeze({ kind: "ACH_CONTROL_FIXED", profile: "control-total-public-2026-r1" }), "https://developer.huntington.com/enterprisepayments/docs/ach-control-total-flat-file");
export const ACK_PACK = flatCandidate("huntington-ack-pipe-1.0-candidate-r1", "Huntington ACK", "pipe-1.0-candidate-r1",
  Object.freeze({ kind: "HUNTINGTON_ACK", profile: "huntington-ack-pipe-1.0-candidate-r1" }), "https://developer.huntington.com/enterprisepayments/docs/file-received-ack-flat-file");
export const BAI2_PACK: FormatPack = Object.freeze({
  ...flatCandidate("huntington-bai2-public-2026-r1", "BAI2", "huntington-bai2-public-2026-r1",
    Object.freeze({ kind: "BAI2", profile: "huntington-bai2-public-2026-r1" }), "https://developer.huntington.com/enterprisepayments/docs/bai2"),
  label: "BAI2 — Huntington public-guide candidate",
  extensions: Object.freeze([".bai", ".bai2", ".txt"]),
});
export const CSV_WIRE_PACK: FormatPack = Object.freeze({
  ...flatCandidate("huntington-csv-wire-public-2026-r1", "CSV Wire", "huntington-csv-wire-public-2026-r1",
    Object.freeze({ kind: "CSV_WIRE", profile: "huntington-csv-wire-public-2026-r1" }), "https://developer.huntington.com/enterprisepayments/docs/wires-payments-automation"),
  label: "CSV Wire — Huntington public-guide candidate",
  extensions: Object.freeze([".csv", ".txt"]),
});
export const ALL_FORMAT_PACKS: readonly FormatPack[] = Object.freeze([...LEGACY_FORMAT_PACKS, ORIGINATION_R2_PACK, RETURNS_PACK, CONTROL_TOTAL_PACK, ACK_PACK, BAI2_PACK, CSV_WIRE_PACK]);

export const HIDDEN_FORMAT_PACKS: readonly FormatPack[] = Object.freeze([RETURNS_PACK, CONTROL_TOTAL_PACK, CSV_WIRE_PACK]);
export const RETIRED_FORMAT_PACKS = Object.freeze(ALL_FORMAT_PACKS.filter(
  pack => !FORMAT_PACKS.includes(pack) && !HIDDEN_FORMAT_PACKS.includes(pack),
));
