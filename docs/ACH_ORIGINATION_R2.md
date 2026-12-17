# ACH origination R2 candidate

R2 is the sole active NACHA Origination profile and directly owns all 52 checks. It retains ruleset revision `nacha-origination-public-2026-r2.2`. See the [current coverage](coverage/active-profiles.json), [retired schema-4 evidence](coverage/nacha-retired-report-schema-4.0.0.json), and [developer transfer instructions](NACHA_R2_HANDOFF.md).

## Settlement Date

Huntington uses the required Effective Entry Date (columns 70–75) for processing. The optional Settlement Date (columns 76–78) accepts three spaces, 000 or a Julian day from 001 through 366. Other values produce a warning only. The 94-character record requirement still applies.

Both historical fixture kits retain their original names and manifests. Under R2, `settlement-date-warning.ach` (288) now passes and `settlement-date-invalid-fail.ach` (ABC) passes with a warning.

## Original R2 release

Profile `nacha-origination-expanded-public-2026-r2`, identifiers profile `origination-expanded-public-2026-r2`, coverage revision `nacha-origination-public-2026-r2`. Source review 2026-10-14. This extends [r1](ACH_ORIGINATION_EXPANDED.md) with declared-descriptor checks; legacy and r1 behavior, coverage snapshots and fixture kits remain unchanged. Candidate only: no complete 2026 Rules qualification, business approval, hosted ReadMe or bank acceptance.

| Rules | Source and supported requirement | Focused evidence |
| --- | --- | --- |
| `description-case`, `description-sec` | [Nacha Company Entry Descriptions amendment](https://www.nacha.org/rules/risk-management-topics-company-entry-descriptions), effective March 20, 2026: PAYROLL occupies the first seven columns of the ten-column field, with three discretionary suffix characters (alphabetic characters remain uppercase); PPD credits. PURCHASE describes consumer WEB debit e-commerce goods purchases, with TEL allowed where standing authorization permits. Supplied September 2026 Basic Supplement screenshots pp. 4-5 corroborate uppercase standardized descriptions including REVERSAL and HCCLAIMPMT, ACCTVERIFY, RETRY PYMT, RETURN FEE, RECLAIM, NONSETTLED, AUTOENROLL, REDEPCHECK and NO CHECK. Their special entry semantics are not inferred. | `tests/nacha-origination-r2.test.ts`: lowercase declarations, discretionary payroll suffixes, known SEC/direction mismatches, freeform descriptions and TEL debit admission. |
| `healthcare-addenda`, `healthcare-trn` | Supplied 2026 Basic Rules p. 92: declared healthcare CCD uses HCCLAIMPMT and, except prenotes, addenda indicator 1 and an 835 TRN reassociation segment in the 80-column payment information field. | Live CCD with TRN, missing addenda, malformed TRN, unknown addenda prerequisites and prenote exemption. |

The parser recognizes case-insensitive declarations so lowercase standardized markers cannot evade their checks. PAYROLL has three discretionary suffix positions; alphabetic suffix characters remain uppercase under the standardized-field character requirement. PURCHASE is recognized within the descriptor, HCCLAIMPMT as the whole ten-column descriptor, and REVERSAL retains r1's within-field semantics. Other freeform descriptions are allowed. Descriptor absence never proves absence of payroll, purchase or healthcare purpose; actual purpose is not inferred from identity or freeform remittance text. TEL standing authorization remains external evidence.

HCCLAIMPMT declares healthcare classification only for this candidate. Non-prenotes require a present type-05 addenda and indicator 1; existing generic count/type/sequence/link checks still apply. [CMS transmittal R1351OTN](https://www.cms.gov/regulations-and-guidance/guidance/transmittals/downloads/r1351otn.pdf), 2014, corroborates the asterisk separators, trace type 1, mandatory TRN02/TRN03 and optional TRN04. The structural TRN check accepts a whole uppercase `TRN*1*trace*company~` segment with an optional fourth data element. It preserves the 80 payload columns and removes only final space padding before syntax evaluation. It checks the segment boundary and required reassociation elements, without claiming full ASC X12 5010 835 element lengths, code sets or business-guide conformance. Malformed prerequisites suppress dependent evaluation; prenotes make the healthcare rules not applicable.

The prior WEB/TEL loan, UN/EDIFACT and opt-in XML CTX source gates remain UNSUPPORTED with no verdict. No tax business guide, original-entry matching, authorization, settlement, account verification or future amendments are added. These public-source structural checks do not establish complete ACH format or Operating Rules support.

## 2026-10-29 correction (issue #52)

This correction published ruleset revision `nacha-origination-public-2026-r2.1` under the existing R2 profile ID. The earlier snapshots preserve the original release.

The generic healthcare structural rule now admits either tilde (`~`) or backslash (`\`) as the final TRN terminator. The public [CMS Transmittal 1351 / CR8619](https://www.cms.gov/regulations-and-guidance/guidance/transmittals/downloads/r1351otn.pdf), dated 2014-02-21/effective 2014-07-01, was re-read on 2026-10-29. Its Attachment 1, PDF page 8, Segment Terminator permits both choices. The main Medicare-specific instruction on PDF page 4 uses tilde; this profile is generic declared healthcare CCD, not a Medicare-only profile. This is narrow qualification against that historical generic structural source, not a claim of complete current ASC X12 835/Nacha requirements or bank approval. No new normative source edition is asserted.

Both terminator characters are excluded from element content, so accepting backslash does not admit a hidden second segment. Whole-segment consumption, trace type 1, nonblank required elements, optional TRN04 and fixed-field trailing padding remain enforced. The prenote exception and malformed addenda/type suppression remain unchanged.

Healthcare/CTX remittance findings now point to addenda payload context; the checker does not claim an exact offending byte. Regression evidence is `tests/nacha-review-regressions.test.ts` plus existing r2 and expanded tests. Full current Rules/business-guide qualification, real purpose and bank acceptance remain open exclusions; no approval flag changes.
