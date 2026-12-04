# Processing safeguards and upload stress kit

> Explorer display update (2026-10-14): full-source browsing replaces the earlier clipped source windows. The editor and fallback have no separate character or long-line cutoff, and source-window buttons are removed.

> Current guards are documented below. Initial safeguard measurements and earlier validation counts are retained as historical evidence; they predate ruleset-2 admission limits and later full-source browsing.


The registry has nine ISO/X12 DEMO profiles and two public-source NACHA candidates. The upload ceiling remains 25 MB; the current engine separately admits at most 8,000,000 decoded UTF-16 units and reports excess as an incomplete resource-limited run. These guards do not establish production approval. See [original NACHA scope](NACHA_SOURCE_REVIEW.md) and [expanded entry types](ACH_ORIGINATION_EXPANDED.md).

## Run policy

- The file picker and worker independently enforce the inclusive 25,000,000-byte limit. The worker checks bytes before decoding or parsing.
- A provisional 10,000 ms deadline starts when Validate is pressed and includes file reading and worker startup. The main page terminates the worker on expiry, invalidates pending reads, clears the run, and enables retry.
- Ten seconds is a conservative starting point, not a measured service-level guarantee. Adjust `VALIDATION_DEADLINE_MS` after representative foreground-browser and ReadMe testing. Background-tab throttling can delay the timer; the deadline is not a memory cap.
- File replacement/removal, format/version changes, and unmount invalidate the entire run, including asynchronous reads. Only the captured file/profile can produce that run's result.
- There is no new user-facing cancellation control. Replacement/removal/navigation retain their existing cleanup behavior.

## Failure categories

A completed validation can produce PASS, PASS WITH WARNINGS, or FAIL. Malformed XML handled by the parser remains a completed FAIL. A file-read error, excessive size, unavailable profile, invalid UTF-8, worker startup/runtime failure, engine exception, or deadline expiry is an incomplete run; results and CSV export remain unavailable.

The worker returns typed failure codes. Unexpected engine exceptions do not forward raw exception text, which could contain source-file values. Syntax findings continue to use the existing safe text rendering.

## File explorer budgets

Explorer work is optional enrichment after validation completes. If it fails or exceeds its separate 10-second preparation window, completed results and CSV export remain available.

The explorer displays the full accepted source without a separate character or long-line cutoff, including in its read-only fallback. Current schema-2 locations come from the parser and bypass the legacy companion index. The legacy mapper for runs without schema-2 provenance retains its 5,000,000-character guard; unmappable legacy findings are explicitly unavailable. Related metadata is limited to 32 targets per finding. These values are implementation guards, not measured browser support claims; see [FILE_EXPLORER.md](FILE_EXPLORER.md).

## Generate the upload kit

A ready-to-use generated directory is committed at [`regression-fixtures/hnb-validator-stress-files/`](../regression-fixtures/hnb-validator-stress-files/README.md). It includes all 14 upload files, instructions, expected outcomes, checksums, and the initial local measurements described below.

From an absolute repository/worktree path, run:

```sh
cd /absolute/path/to/HNB-File-Validation-Wizard
npm run generate:stress-files -- /private/tmp/hnb-validator-stress-files
```

Use a dedicated output directory: regeneration replaces the known generated files there. The ready-to-use payloads are also tracked in Git; use disposable output for comparisons and preserve their original bytes. The committed generator and its tests reproduce all 14 cases. `README.md` and `manifest.json` in the output identify each file's format/version, purpose, expected behavior, exact bytes, and checksum.

The kit covers small XML/EDI baselines, empty XML, invalid UTF-8, prohibited declarations, late malformed XML, 24,999,999/25,000,000/25,000,001-byte boundaries, 50,000 XML payment blocks, 5,000 nested XML levels, 50,000 EDI transactions, a 5 MB EDI element, and 250,000 additional short EDI segments.

All data is synthetic. These are stress inputs for limited demo checks, not standards-conforming payment fixtures. Run standard cases first, then the deep/dense cases individually in a local preview or ReadMe draft. Browser memory exhaustion is still possible despite a time limit. No input is guaranteed to force a timeout on every machine; deterministic deadline tests use a silent worker instead.

## Test interpretation

`tests/worker-request.test.ts` checks the worker byte boundary, decoding failures, malformed XML, and engine exception handling. `tests/run-lifecycle.test.ts` tests deadline termination, retry, stale reads/messages, invalidation, and failure presentation with a simulated worker and fake clock. `npm run test:stress-files` verifies generated bytes, encoding, manifest hashes, and EDI header positions.

For each manual upload, record browser/version, local versus ReadMe environment, elapsed time, result or failure message, responsiveness, and successful recovery using the small baseline. Actual browser and ReadMe results are required before claiming a supported performance envelope. Node worker measurements can guide investigation but do not establish browser memory usage or hosted acceptance.

## Historical initial local measurements

These observations predate the current ruleset-2 resource limits. The kit's [LOCAL-RESULTS.md](../regression-fixtures/hnb-validator-stress-files/LOCAL-RESULTS.md) and JSON measurements are preserved unchanged; they are not current expected outcomes or browser acceptance.

Single-run diagnostic measurements on Node v26.5.0/macOS used the bundled worker in fresh Node worker threads, a 10-second parent watchdog, and a deliberately restricted 256 MB old-generation heap. Small baselines took 17–42 ms; 50,000 XML blocks took 175 ms, 50,000 EDI transactions 99 ms, a 5 MB EDI element 18 ms, and 250,000 extra EDI segments 92 ms. These are local observations including startup, not browser budgets.

The 24,999,999-byte and 25,000,000-byte XML text-node cases exhausted that artificial heap cap after approximately 1.2–1.4 seconds. The 5,000-level XML returned ENGINE_ERROR in 23 ms. The 25,000,001-byte input returned FILE_TOO_LARGE before parsing. Empty and malformed XML and prohibited declarations returned completed FAIL; invalid UTF-8 returned INVALID_ENCODING. No case reached the deadline. Retain the 25 MB limit provisionally; actual browser memory and responsiveness remain unverified.

## Historical safeguard validation

All 50 Vitest tests and the generated-kit integrity test passed. TypeScript checking, the standalone production build, and ReadMe package generation passed. The tests reused installed dependencies through a temporary worktree dependency link and a temporary Vite filesystem allow-list for that link; neither changes production configuration. Browser/Playwright and hosted ReadMe testing were not run; they remain acceptance work.

## Historical file explorer safeguard validation (2026-09-18)

The non-browser `npm run validate:core` path passed 102 Vitest tests across 18 files, the generated-kit integrity test, TypeScript/standalone build, ReadMe package generation, and a static package-contract test. Coverage includes canonical line-ending/Unicode/EOF mappings, UTF-8 BOM handling, ReadMe-safe XML declaration detection, legacy-equivalent EDI tokenization, XML/EDI rule locations, duplicate EDI occurrences, related-target truncation, index-budget degradation, filtered finding navigation, severity-specific source highlights, the simplified finding-details interface, pagination, accepted-run lifecycle, enrichment failure, stale messages, focus preservation, the six-location multi-finding PAIN demo, and its clean resolved companion. Browser performance and hosted ReadMe acceptance were not run and remain unverified.

## Ruleset 2 admission and cleanup

The 25,000,000-byte cap remains an admission ceiling, not a promise that every smaller file can be assessed. Additional provisional limits are 8,000,000 decoded UTF-16 units, 100,000 XML nodes/EDI segments, XML depth 128, 1,000,000 units per XML scalar/EDI segment and 5,000 occurrence evaluations. Resource exhaustion is INCOMPLETE, never PASS or a structural FAIL. The external watchdog remains 10 seconds.

The editor receives the full accepted source and renders its visible viewport. Source-window paging and clipping are removed. The fallback also displays the full source. Clear/remove/unmount empties source DOM, details, accepted results and input state; generation invalidation disposes workers, deadlines, announcements and delayed focus. JavaScript GC prevents any secure memory-zeroization guarantee.

Local diagnostics are opt-in through a details disclosure and contain only profile/build plus elapsed read/core/enrichment phase markers. They are neither transmitted nor persisted and omit filenames/source/payment values. Browser acceptance attachments distinguish wall time and source-DOM recovery from unmeasured process memory/GC behavior.
