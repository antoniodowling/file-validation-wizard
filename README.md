# File Format Validation Wizard

The Wizard offers PAIN.001 V3 (`pain.001.001.03`) and NACHA Origination R2 (`origination-expanded-public-2026-r2`). Files are validated locally. NACHA reconciles its own batch and file controls.

Ten profiles are retired from customer selection and worker validation: PAIN.001 .09/.13, PAIN.008 .02/.08/.12, standalone EDI 820 004010/005010/008030, File Received ACK, and BAI2. Three more are deferred: ACH Returns, Huntington Control Total, and CSV Wire. Their definitions, fixtures, and historical coverage remain available. NACHA R2 retains shared CTX X12 remittance parsing. See [retirement tracking #65](https://github.com/antoniodowling/file-validation-wizard/issues/65).

Existing rule results are limited to their declared candidate/DEMO checks and cannot establish Product, SC or FT approval, bank acceptance or payment readiness.
## Developer handoff

Start with [the developer guide](docs/DEVELOPER_HANDOFF.md). For copy/paste installation, use [readme-package/INSTALLATION.md](readme-package/INSTALLATION.md). This repository contains a demo, not an approved production validator.

| Path | Purpose |
| --- | --- |
| `src/` | Editable TypeScript source, styles, catalog, parsers, and rules |
| `readme-package/` | Generated, checked-in copy/paste deliverables for ReadMe |
| `demo-files/` | Synthetic starter demos, regression fixtures, and stress files; see the index below |
| `tests/` | Unit tests and Playwright browser tests |
| `scripts/` | ReadMe packaging, fixture generation, build provenance, and coverage exports |
| `docs/` | Handoff instructions, file-explorer contract, accessibility follow-ups, and historical design review |

## Local development

```sh
git clone https://github.com/antoniodowling/file-validation-wizard.git
cd file-validation-wizard
npm ci
npm run dev
```

Use Node.js 22.12 or newer (`nvm use` selects the version in `.nvmrc`).

| Command | Checks |
| --- | --- |
| `npm run validate:core` | Unit tests, stress-kit integrity, TypeScript, the standalone build, ReadMe-package regeneration, and static package checks |
| `npm run validate` | Everything in `validate:core`, plus Playwright browser tests |
| `npm run check:readme-drift` | Whether `readme-package/` matches the Git checkpoint; it does not regenerate files |

Before running browser tests, install Chromium, Firefox, and WebKit with `npx playwright install`. On Linux, use `npx playwright install --with-deps` if system dependencies are missing. With `CI_MODE=lean`, the required Fast CI check classifies the complete change, checks whitespace, and builds source changes; selected synthetic fixture and CI-control changes also run their relevant checks. Documentation-only changes skip dependency installation and the build. The manually dispatched **Validate handoff** workflow retains core checks, generated-package drift detection, and all three browser projects; run it before release or handoff. A fast merge is not release qualification. Run the drift check after regeneration and committing any generated changes.

To check the retained format exports independently, run `npm test -- tests/retirement-baseline.test.ts` with the locked dependencies. The suite pins the November 30, 2026 UTC fixture date and reports JSON and CSV drift by profile and sample. Compare the named scenario before refreshing any export evidence.

## Demo and test files

Most files in `demo-files/` are regression fixtures for automated tests. Start with the examples below for a manual walkthrough. They link to existing fixtures; the larger kits remain in their original locations.

Generated fixtures use synthetic data. The BAI2 kit also preserves the public guide’s illustrative sample separately; it is not customer data or independently accepted bank conformance evidence. PASS means that the file passes the selected profile's implemented checks. These files are not approved payment instructions.

### Current manual examples

The public catalog offers only the profiles below. Historical fixture kits remain in the repository, but must not be presented as customer-selectable options.

| Select format | Select version | Synthetic files | Scope |
| --- | --- | --- | --- |
| PAIN.001 | `pain.001.001.03` (V3) | [Download the synthetic V3 sample](demo-files/pain.001.001.03-pass.xml) | Shared XML parser, limited structural rules |
| NACHA | `origination-expanded-public-2026-r2` | [PASS](demo-files/ach-candidates/origination-healthcare-pass.ach), [PASS WITH WARNINGS](demo-files/nacha-expanded/effective-weekend-warning.ach), [FAIL](demo-files/ach-candidates/origination-healthcare-missing-fail.ach), [FAIL with warning + error](demo-files/mixed-findings/nacha-r2-fail-with-warnings.ach) | 52 checks including CTX remittance and declared healthcare |

Each **FAIL with warning + error** retains both findings, with the overall result FAIL. No candidate implies complete Nacha Rules conformance, real payment-purpose verification or Huntington production acceptance. An archived PAIN.001.001.09 mixed-findings case exists for direct historical regression, not current customer demonstration.

### Regression fixtures

Each kit covers valid inputs, specific errors, warnings, or unsupported cases. Each manifest records expected results, SHA-256 checksums and profile or rule expectations; the existing XML/ACH/stress kits also record byte counts. Use the profile named in the kit only for direct historical regression; retired formats cannot be selected in the current wizard.

| Location | Files | Profile / purpose |
| --- | ---: | --- |
| XML files directly in `demo-files/` | 6 | PAIN.001.001.09 result presentation, malformed XML, and prerequisite handling; hashes are recorded in [synthetic provenance](tests/fixtures/synthetic-provenance.json) |
| [nacha/](demo-files/nacha/README.md) | 69 | Original **Public specification profile (2026 review)**, retained for regression and historical comparisons |
| [nacha-expanded/](demo-files/nacha-expanded/README.md) | 159 | **Expanded entry types — public-source candidate (2026 r1)**, retained alongside r2 |
| [ach-candidates/](demo-files/ach-candidates/README.md) | 57 | Latest origination r2, ordinary Returns/COR, control totals, and ACK candidates; each manifest entry names its profile |
| [bai2/](demo-files/bai2/README.md) | 22 | Huntington BAI2 candidate: 21 synthetic fixtures and one preserved public guide sample |
| [csv-wire/](demo-files/csv-wire/README.md) | 23 | Synthetic domestic/international USD CSV Wire input, failures and unsupported scenarios; separate candidate r1 and manifest |
| [mixed-findings/](demo-files/mixed-findings/README.md) | 2 | One PAIN.001.001.09 DEMO and one NACHA r2 candidate example, each producing FAIL with one error and one warning |

The remaining PAIN.001 examples cover:

- [syntax-error.xml](demo-files/pain.001.001.09-syntax-error.xml): the correct namespace with an unclosed `PmtInf` element, producing FAIL with parser-position navigation.
- [multiple-errors.xml](demo-files/pain.001.001.09-multiple-errors.xml) and [multiple-errors-resolved.xml](demo-files/pain.001.001.09-multiple-errors-resolved.xml): a broken message container and its corrected companion. The broken file also has a blank message ID and nonnumeric transaction count, but reports only the container error until that prerequisite is valid. Descendant checks and the dependent declaration advisory are skipped. The corrected companion passes the current DEMO checks; the original preserves earlier report history.

Keep all profile revisions and their fixtures. Malformed inputs, fixed-width spaces, line endings, and historical expectations are intentional; do not normalize them. The kit READMEs describe generation and comparison procedures.

### Stress files

The [14-file stress kit](demo-files/hnb-validator-stress-files/README.md) covers XML and EDI baselines, malformed encoding, byte limits, parser budgets, and incomplete runs. Its README lists the required profile and expected behavior for every file. It remains an immutable historical regression kit for direct archived-parser and resource-boundary tests, not a set of current selectable wizard profiles.

## Catalog and validation profiles

The Wizard offers PAIN.001 V3 (`pain.001.001.03`) and NACHA Origination R2 (`origination-expanded-public-2026-r2`). ACH Returns, Huntington Control Total and CSV Wire are deferred. Their parsers, coverage, and fixtures remain available for internal regression tests through the offline entry points. The standalone and ReadMe builds contain only the two active profile bindings, with shared CTX and legacy report-location support.

The ten retired profiles are PAIN.001 .09 and .13, PAIN.008 .02, .08 and .12, standalone EDI 820 004010, 005010 and 008030, File Received ACK, and BAI2. NACHA R2 retains its 52 checks and shared X12 remittance parsing. [R2 scope](docs/ACH_ORIGINATION_R2.md)

[Current executable coverage](docs/coverage/active-profiles.json) is separate from the [immutable published 15-profile schema-4 evidence](docs/coverage/report-schema-4.0.0.json). `npm run export:coverage` regenerates **only** the active artifact, not the published historical report. Existing historical fixtures, versions, SHA-256 checks and report interpretation remain preserved.

To enable a production pack, provide its exact version identifiers, approved guide URL, approved rules and fixtures, and Product/SC/FT sign-offs. The registry fails closed when any of those production release gates are missing.

Selected files are read and validated in a Web Worker. The app has no backend, analytics, remote validation, history, or selected-file persistence.

## ReadMe package

ReadMe is the documentation platform that hosts the portal. The ReadMe package is the generated code and installation guide for embedding this wizard there; it is separate from this repository's `README.md`.

Run `npm run build:readme` to bundle the source and generate the six checked-in files in `readme-package/`. Edit source or templates, then regenerate; do not edit generated files directly.

- `custom-page.html` — the wizard-only ReadMe Custom Page mount;
- `custom-page-file-explorer.html` — the independent wizard-plus-File-Explorer Custom Page mount;
- `custom-css.css` — portal-scoped styles for Appearance > Custom CSS;
- `PaymentFileValidator.mdx` — a reusable inline Guide component with optional format/version presets;
- `custom-javascript.js` — the site-wide guarded application bundle for Appearance > Custom JavaScript; and
- `INSTALLATION.md` — instructions for installing and testing the package.

Error and warning rows show a one-based **Line** number or range in both dedicated demos and compact mounts. Missing-field findings identify **Context** lines; whole-file and unmappable findings are labeled explicitly. The line refers to the primary source target, which the explorer opens. Related targets may remain in report metadata; the explorer does not provide secondary-target navigation.

The same shared JavaScript and CSS support both dedicated demos, inline Guide components, and link-triggered modals. The explorer page opts in explicitly; the wizard-only page, inline instances, and modal instances keep the compact workflow. See the installation guide for page creation and linking details.

The JavaScript bundle includes the validation worker and requires no hosted validator assets or backend. Follow `readme-package/INSTALLATION.md` to install and test it in an unpublished ReadMe page.

## Processing safeguards

The worker independently enforces the 25 MB limit. Runs have a provisional 10-second deadline and distinguish incomplete execution from a completed file FAIL. The ready-to-use files are in [demo-files/hnb-validator-stress-files/](demo-files/hnb-validator-stress-files/README.md); see [processing limits and the synthetic upload kit](docs/PROCESSING_LIMITS.md) for behavior, reproducible files, and remaining browser acceptance.

See [the file explorer implementation](docs/FILE_EXPLORER.md) for coordinate semantics, location quality, full-source browsing, the legacy index budget, and the hosted acceptance boundary.

## Pre-finalization to-do

- Complete the remaining manual and hosted WCAG 2.2 AA checks in
  [`docs/ACCESSIBILITY_FOLLOW_UPS.md`](docs/ACCESSIBILITY_FOLLOW_UPS.md) before finalization.
- Verify the generated package in ReadMe staging, including Blob-worker compatibility and coexistence with the portal's existing Custom JavaScript.
- Document the smallest hosted-asset fallback only if ReadMe's content security policy blocks the embedded worker.

## Coverage and historical evidence

See [coverage and export semantics](docs/coverage/README.md) and [implementation evidence and remaining gates](docs/IMPLEMENTATION_EVIDENCE.md). The [historical September bundle receipt](docs/evidence/ruleset-2/receipt.json) records its original bundle, not later regenerated files. ISO/X12 and ACH profiles have separate coverage revisions; local test results do not establish bank acceptance or production approval.

The fast lane checks changed JSON and non-negative XML syntax and runs selected synthetic fixture contract tests.
