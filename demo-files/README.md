# Current manual demo files

Only selectable Wizard formats are included here. All examples are synthetic; PASS is not bank acceptance or payment readiness.

| Folder | Exact selection | Declared rules | Targeted examples |
| --- | --- | ---: | ---: |
| [PAIN.001 V3](pain-001-v3/) | PAIN.001 / pain.001.001.03 | 11 | 10 |
| [NACHA R2](nacha-r2/) | NACHA / origination-expanded-public-2026-r2 | 52 | 51 |

Each profile has pass, negative, warning and mixed folders. Every triggerable rule has a dedicated file named for its rule ID. The reversal-marker failure necessarily co-triggers the descriptor case check. Warnings alone do not produce FAIL. Two configured non-empty checks cannot independently fail through the existing parser pipeline; the empty-file demos show the earlier actual parser failure.

[Manifest](manifest.json) declares exact expected statuses, error/warning IDs and copy provenance. Run `npm test -- tests/active-demo-files.test.ts`. Historical kits and unsupported formats remain in [regression-fixtures](../regression-fixtures/), byte-preserved; published evidence paths resolve by substituting the original demo-files/ prefix.

## pain-001-v3

| File | Result | Expected findings |
| --- | --- | --- |
| [mixed/error-and-warning.xml](pain-001-v3/mixed/error-and-warning.xml) | FAIL | iso.message-id (ERROR), demo.xml-declaration (WARNING) |
| [mixed/multiple-errors.xml](pain-001-v3/mixed/multiple-errors.xml) | FAIL | iso.message-id (ERROR), iso.transaction-count-type (ERROR), iso.payment-information (ERROR) |
| [negative/empty-source.xml](pain-001-v3/negative/empty-source.xml) | FAIL | iso.well-formed (ERROR) |
| [negative/iso.document-root.xml](pain-001-v3/negative/iso.document-root.xml) | FAIL | iso.document-root (ERROR) |
| [negative/iso.group-header.xml](pain-001-v3/negative/iso.group-header.xml) | FAIL | iso.group-header (ERROR) |
| [negative/iso.message-container.xml](pain-001-v3/negative/iso.message-container.xml) | FAIL | iso.message-container (ERROR) |
| [negative/iso.message-id.xml](pain-001-v3/negative/iso.message-id.xml) | FAIL | iso.message-id (ERROR) |
| [negative/iso.namespace-version.xml](pain-001-v3/negative/iso.namespace-version.xml) | FAIL | iso.namespace-version (ERROR) |
| [negative/iso.payment-information.xml](pain-001-v3/negative/iso.payment-information.xml) | FAIL | iso.payment-information (ERROR) |
| [negative/iso.safe-declarations.xml](pain-001-v3/negative/iso.safe-declarations.xml) | FAIL | iso.safe-declarations (ERROR) |
| [negative/iso.transaction-count-type.xml](pain-001-v3/negative/iso.transaction-count-type.xml) | FAIL | iso.transaction-count-type (ERROR) |
| [negative/iso.well-formed.xml](pain-001-v3/negative/iso.well-formed.xml) | FAIL | iso.well-formed (ERROR) |
| [pass/valid.xml](pain-001-v3/pass/valid.xml) | PASS | None |
| [warning/demo.xml-declaration.xml](pain-001-v3/warning/demo.xml-declaration.xml) | PASS_WITH_WARNINGS | demo.xml-declaration (WARNING) |

## nacha-r2

| File | Result | Expected findings |
| --- | --- | --- |
| [mixed/error-and-warning.ach](nacha-r2/mixed/error-and-warning.ach) | FAIL | nacha.healthcare-addenda (ERROR), nacha.effective-weekend (WARNING) |
| [mixed/multiple-errors.ach](nacha-r2/mixed/multiple-errors.ach) | FAIL | nacha.creation-date (ERROR), nacha.service-class (ERROR), nacha.entry-required (ERROR), nacha.routing (ERROR) |
| [negative/empty-source.ach](nacha-r2/negative/empty-source.ach) | FAIL | nacha.framing (ERROR) |
| [negative/nacha.addenda-count.ach](nacha-r2/negative/nacha.addenda-count.ach) | FAIL | nacha.addenda-count (ERROR) |
| [negative/nacha.addenda-indicator.ach](nacha-r2/negative/nacha.addenda-indicator.ach) | FAIL | nacha.addenda-indicator (ERROR) |
| [negative/nacha.addenda-link.ach](nacha-r2/negative/nacha.addenda-link.ach) | FAIL | nacha.addenda-link (ERROR) |
| [negative/nacha.addenda-sequence.ach](nacha-r2/negative/nacha.addenda-sequence.ach) | FAIL | nacha.addenda-sequence (ERROR) |
| [negative/nacha.addenda-type.ach](nacha-r2/negative/nacha.addenda-type.ach) | FAIL | nacha.addenda-type (ERROR) |
| [negative/nacha.ascii.ach](nacha-r2/negative/nacha.ascii.ach) | FAIL | nacha.ascii (ERROR) |
| [negative/nacha.batch-count.ach](nacha-r2/negative/nacha.batch-count.ach) | FAIL | nacha.batch-count (ERROR) |
| [negative/nacha.batch-credit.ach](nacha-r2/negative/nacha.batch-credit.ach) | FAIL | nacha.batch-credit (ERROR) |
| [negative/nacha.batch-debit.ach](nacha-r2/negative/nacha.batch-debit.ach) | FAIL | nacha.batch-debit (ERROR) |
| [negative/nacha.batch-hash.ach](nacha-r2/negative/nacha.batch-hash.ach) | FAIL | nacha.batch-hash (ERROR) |
| [negative/nacha.batch-mirror.ach](nacha-r2/negative/nacha.batch-mirror.ach) | FAIL | nacha.batch-mirror (ERROR) |
| [negative/nacha.batch-number.ach](nacha-r2/negative/nacha.batch-number.ach) | FAIL | nacha.batch-number (ERROR) |
| [negative/nacha.batch-required.ach](nacha-r2/negative/nacha.batch-required.ach) | FAIL | nacha.batch-required (ERROR) |
| [negative/nacha.blocking.ach](nacha-r2/negative/nacha.blocking.ach) | FAIL | nacha.blocking (ERROR) |
| [negative/nacha.creation-date.ach](nacha-r2/negative/nacha.creation-date.ach) | FAIL | nacha.creation-date (ERROR) |
| [negative/nacha.creation-time.ach](nacha-r2/negative/nacha.creation-time.ach) | FAIL | nacha.creation-time (ERROR) |
| [negative/nacha.ctx-remittance.ach](nacha-r2/negative/nacha.ctx-remittance.ach) | FAIL | nacha.ctx-remittance (ERROR) |
| [negative/nacha.description-case.ach](nacha-r2/negative/nacha.description-case.ach) | FAIL | nacha.description-case (ERROR) |
| [negative/nacha.description-sec.ach](nacha-r2/negative/nacha.description-sec.ach) | FAIL | nacha.description-sec (ERROR) |
| [negative/nacha.effective-date.ach](nacha-r2/negative/nacha.effective-date.ach) | FAIL | nacha.effective-date (ERROR) |
| [negative/nacha.entry-amount.ach](nacha-r2/negative/nacha.entry-amount.ach) | FAIL | nacha.entry-amount (ERROR) |
| [negative/nacha.entry-required.ach](nacha-r2/negative/nacha.entry-required.ach) | FAIL | nacha.entry-required (ERROR) |
| [negative/nacha.field-padding.ach](nacha-r2/negative/nacha.field-padding.ach) | FAIL | nacha.field-padding (ERROR) |
| [negative/nacha.file-batches.ach](nacha-r2/negative/nacha.file-batches.ach) | FAIL | nacha.file-batches (ERROR) |
| [negative/nacha.file-blocks.ach](nacha-r2/negative/nacha.file-blocks.ach) | FAIL | nacha.file-blocks (ERROR) |
| [negative/nacha.file-count.ach](nacha-r2/negative/nacha.file-count.ach) | FAIL | nacha.file-count (ERROR) |
| [negative/nacha.file-credit.ach](nacha-r2/negative/nacha.file-credit.ach) | FAIL | nacha.file-credit (ERROR) |
| [negative/nacha.file-debit.ach](nacha-r2/negative/nacha.file-debit.ach) | FAIL | nacha.file-debit (ERROR) |
| [negative/nacha.file-hash.ach](nacha-r2/negative/nacha.file-hash.ach) | FAIL | nacha.file-hash (ERROR) |
| [negative/nacha.file-header.ach](nacha-r2/negative/nacha.file-header.ach) | FAIL | nacha.file-header (ERROR) |
| [negative/nacha.framing.ach](nacha-r2/negative/nacha.framing.ach) | FAIL | nacha.framing (ERROR) |
| [negative/nacha.healthcare-addenda.ach](nacha-r2/negative/nacha.healthcare-addenda.ach) | FAIL | nacha.healthcare-addenda (ERROR) |
| [negative/nacha.healthcare-trn.ach](nacha-r2/negative/nacha.healthcare-trn.ach) | FAIL | nacha.healthcare-trn (ERROR) |
| [negative/nacha.odfi.ach](nacha-r2/negative/nacha.odfi.ach) | FAIL | nacha.odfi (ERROR) |
| [negative/nacha.originator-status.ach](nacha-r2/negative/nacha.originator-status.ach) | FAIL | nacha.originator-status (ERROR) |
| [negative/nacha.record-order.ach](nacha-r2/negative/nacha.record-order.ach) | FAIL | nacha.record-order (ERROR) |
| [negative/nacha.remittance-required.ach](nacha-r2/negative/nacha.remittance-required.ach) | FAIL | nacha.remittance-required (ERROR) |
| [negative/nacha.reserved.ach](nacha-r2/negative/nacha.reserved.ach) | FAIL | nacha.reserved (ERROR) |
| [negative/nacha.reversal-marker.ach](nacha-r2/negative/nacha.reversal-marker.ach) | FAIL | nacha.reversal-marker (ERROR), nacha.description-case (ERROR) |
| [negative/nacha.reversal-transaction.ach](nacha-r2/negative/nacha.reversal-transaction.ach) | FAIL | nacha.reversal-transaction (ERROR) |
| [negative/nacha.routing.ach](nacha-r2/negative/nacha.routing.ach) | FAIL | nacha.routing (ERROR) |
| [negative/nacha.sec-code.ach](nacha-r2/negative/nacha.sec-code.ach) | FAIL | nacha.sec-code (ERROR) |
| [negative/nacha.sec-transaction.ach](nacha-r2/negative/nacha.sec-transaction.ach) | FAIL | nacha.sec-transaction (ERROR) |
| [negative/nacha.service-class.ach](nacha-r2/negative/nacha.service-class.ach) | FAIL | nacha.service-class (ERROR) |
| [negative/nacha.settlement-date.ach](nacha-r2/negative/nacha.settlement-date.ach) | FAIL | nacha.settlement-date (ERROR) |
| [negative/nacha.trace-order.ach](nacha-r2/negative/nacha.trace-order.ach) | FAIL | nacha.trace-order (ERROR) |
| [negative/nacha.trace-unique.ach](nacha-r2/negative/nacha.trace-unique.ach) | FAIL | nacha.trace-unique (ERROR) |
| [negative/nacha.trace.ach](nacha-r2/negative/nacha.trace.ach) | FAIL | nacha.trace (ERROR) |
| [negative/nacha.transaction-code.ach](nacha-r2/negative/nacha.transaction-code.ach) | FAIL | nacha.transaction-code (ERROR) |
| [negative/nacha.web-credit-originator.ach](nacha-r2/negative/nacha.web-credit-originator.ach) | FAIL | nacha.web-credit-originator (ERROR) |
| [pass/ccd-pass.ach](nacha-r2/pass/ccd-pass.ach) | PASS | None |
| [pass/ctx-pass.ach](nacha-r2/pass/ctx-pass.ach) | PASS | None |
| [pass/mixed-entry-types-pass.ach](nacha-r2/pass/mixed-entry-types-pass.ach) | PASS | None |
| [pass/mixed-five-sec-pass.ach](nacha-r2/pass/mixed-five-sec-pass.ach) | PASS | None |
| [pass/origination-healthcare-pass.ach](nacha-r2/pass/origination-healthcare-pass.ach) | PASS | None |
| [pass/origination-payroll-suffix-pass.ach](nacha-r2/pass/origination-payroll-suffix-pass.ach) | PASS | None |
| [pass/ppd-pass.ach](nacha-r2/pass/ppd-pass.ach) | PASS | None |
| [pass/tel-pass.ach](nacha-r2/pass/tel-pass.ach) | PASS | None |
| [pass/web-pass.ach](nacha-r2/pass/web-pass.ach) | PASS | None |
| [warning/nacha.effective-weekend.ach](nacha-r2/warning/nacha.effective-weekend.ach) | PASS_WITH_WARNINGS | nacha.effective-weekend (WARNING) |
| [warning/settlement-date-populated.ach](nacha-r2/warning/settlement-date-populated.ach) | PASS_WITH_WARNINGS | nacha.settlement-date (WARNING) |
