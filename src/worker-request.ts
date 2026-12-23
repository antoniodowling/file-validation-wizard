import { isoProvenanceFor, originationProvenanceFor } from "./coverage-report";
import { findEnabledFormatPack, PAIN_001_V3_PACK, ORIGINATION_R2_PACK } from "./format-packs";
import { parseIso } from "./parsers/iso";
import { parseNacha } from "./parsers/nacha";
import { ResourceLimitError } from "./resource-policy";
import { MAX_FILE_BYTES, type WorkerRequest, type WorkerResponse } from "./types";
import { validateWithParser } from "./validation-engine";

export function validateWorkerRequest(request: WorkerRequest): WorkerResponse {
  // Check before decoding or parsing, independently of the file-picker policy.
  if (request.bytes.byteLength > MAX_FILE_BYTES) return { type: "error", code: "FILE_TOO_LARGE" };
  const pack = findEnabledFormatPack(request.packId);
  if (!pack || (pack.id !== PAIN_001_V3_PACK.id && pack.id !== ORIGINATION_R2_PACK.id)) {
    return { type: "error", code: "PROFILE_UNAVAILABLE" };
  }
  const iso = pack.id === PAIN_001_V3_PACK.id;

  let source: string;
  try {
    source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: !iso }).decode(request.bytes);
  } catch {
    return { type: "error", code: "INVALID_ENCODING" };
  }
  try {
    const run = iso
      ? validateWithParser(request.fileName, source, pack, parseIso, isoProvenanceFor)
      : validateWithParser(request.fileName, source, pack, parseNacha, originationProvenanceFor);
    return request.includeExplorer || request.includeFindingLines
      ? {
          type: "complete",
          run,
          source,
          ...(request.snapshotId === undefined ? {} : { snapshotId: request.snapshotId }),
          explorerPending: true,
        }
      : { type: "complete", run };
  } catch (error) {
    if (error instanceof ResourceLimitError) return { type: "error", code: "RESOURCE_LIMIT" };
    // Parser exceptions can contain file content. Send a category, not raw exception text.
    return { type: "error", code: "ENGINE_ERROR" };
  }
}
