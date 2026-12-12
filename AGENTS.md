# File Format Validation Wizard

Keep changes scoped. Review the complete current-head diff and follow required CI and branch protections.

## Development and validation
Start with the [README](README.md) for current commands and the [developer handoff](docs/DEVELOPER_HANDOFF.md) for architecture and installation details. Use Node 22.12+ and `npm ci` as needed. Run focused tests during development and `npm run validate:core` for affected application and package changes. For browser validation use the applicable Playwright projects and report omitted browser coverage. Release or handoff requires the browser and package evidence specified in the README. Regenerate affected `readme-package/` artifacts from source and templates with `npm run build:readme`, then run `npm run check:readme-drift` at the committed checkpoint. Follow the trusted Fast CI classification for prose-only work.

## Product and privacy boundaries
Validate files locally; never upload payment files, raw content, credentials or customer data. Use synthetic inputs. Preserve the [active PAIN.001 V3 and NACHA Origination R2 profiles](docs/coverage/active-profiles.json), NACHA batch/file reconciliation, shared CTX parsing, and published coverage snapshots and fixture manifests. Retired or deferred profiles stay outside executable and customer-selectable scope. Verify bank acceptance, payment readiness and Product/SC/FT sign-offs separately from candidate or DEMO results.

Use the [installation guide](readme-package/INSTALLATION.md) when changing the portal package. Preserve browser compatibility, accessibility and the public handoff contract. Update affected docs and fixtures when contracts, rule coverage or scope change. Keep confidential infrastructure, employer or personal data, secrets, internal instructions and unapproved telemetry out of this public repository. Production release and external installation require their own authorization.
