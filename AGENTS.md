# File Format Validation Wizard

Apply applicable global development instructions. Keep changes scoped, independently resolve routine implementation choices, validate the actual diff, perform substantive current-head review and follow required CI/native protections. Source delivery is distinct from release or publication.

## Development and validation
Read [developer handoff](docs/DEVELOPER_HANDOFF.md) for architecture and [README](README.md) for current commands and supported profiles. Editable TypeScript in src/; tests/ unit/browser; scripts/ generation; demo-files/ synthetic inputs. Use Node 22.12+ and npm ci when dependencies are needed. Use focused tests while developing; npm run validate:core for affected source/package qualification; npm run validate for release/handoff including Playwright. After source/package changes regenerate checked-in readme-package/ through documented scripts and verify npm run check:readme-drift at the committed checkpoint. Do not hand-edit generated artifacts to mask drift. Follow current trusted Fast CI classification; prose-only work does not require application build.

## Product and privacy boundaries
Validate files locally; never upload payment files, raw content, credentials or customer data. Use synthetic fixtures only. Preserve declared PAIN.001 V3 and NACHA Origination R2 profiles, NACHA batch/file reconciliation and shared CTX parsing. Retired/deferred profiles remain historical fixtures, not customer-selectable or executable without an explicit scope change. Do not infer bank acceptance, payment readiness or Product/SC/FT approval from candidate/DEMO rule results.

For packaging, use [installation](readme-package/INSTALLATION.md). Preserve browser/runtime compatibility, accessibility and public handoff contract. Changes to contracts, rule coverage and product scope update the affected docs/fixtures. Public repository: never add confidential infrastructure, employer or personal data, secrets, internal operational instructions or unapproved telemetry/disclosure. Source merge is not approved production release or external installation.
