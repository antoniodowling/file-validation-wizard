import "./nacha-fixture-clock";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_DECODED_UNITS } from "../src/resource-policy";
import { MAX_FILE_BYTES, type WorkerRequest } from "../src/types";
import { ORIGINATION_R2_PACK, RETIRED_FORMAT_PACKS, HIDDEN_FORMAT_PACKS } from "../src/format-packs";
import { validateWorkerRequest } from "../src/worker-request";
import { validateSource } from "../src/validation";
import { validPain001 } from "./helpers";

vi.mock("../src/validation", async (original) => {
  const actual = await original<typeof import("../src/validation")>();
  return { ...actual, validateSource: vi.fn(actual.validateSource) };
});
const request = (bytes: ArrayBuffer, packId = "pain-001-03"): WorkerRequest =>
  ({ type: "validate", packId, fileName: "test.xml", bytes });
const encoded = (source: string): ArrayBuffer => new TextEncoder().encode(source).buffer;

beforeEach(() => { vi.mocked(validateSource).mockClear(); });

describe("worker input and failure boundaries", () => {
  it("rejects oversized bytes before decoding, profile lookup, or parsing", () => {
    expect(validateWorkerRequest(request(new ArrayBuffer(MAX_FILE_BYTES + 1), "missing")))
      .toEqual({ type: "error", code: "FILE_TOO_LARGE" });
    expect(validateSource).not.toHaveBeenCalled();
  });
  it("permits the exact byte limit through the size gate", () => {
    const source = validPain001.replace("pain.001.001.99", "pain.001.001.03");
    const response = validateWorkerRequest(request(encoded(source.padEnd(MAX_FILE_BYTES, " "))));
    expect(response).toEqual({ type: "error", code: "RESOURCE_LIMIT" });
    expect(validateSource).toHaveBeenCalledOnce();
  });
  it("distinguishes an unavailable profile and invalid UTF-8", () => {
    expect(validateWorkerRequest(request(encoded("test"), "missing")))
      .toEqual({ type: "error", code: "PROFILE_UNAVAILABLE" });
    expect(validateWorkerRequest(request(new Uint8Array([0xc3, 0x28]).buffer)))
      .toEqual({ type: "error", code: "INVALID_ENCODING" });
    expect(validateSource).not.toHaveBeenCalled();
  });
  it("rejects all retired and hidden profile IDs before validation or decoding", () => {
    const unavailable = [...RETIRED_FORMAT_PACKS, ...HIDDEN_FORMAT_PACKS];
    expect(unavailable).toHaveLength(13);
    for (const pack of unavailable) {
      expect(validateWorkerRequest(request(encoded("synthetic"), pack.id)), pack.id)
        .toEqual({ type: "error", code: "PROFILE_UNAVAILABLE" });
    }
    expect(validateSource).not.toHaveBeenCalled();
  });
  it("keeps malformed XML as a completed FAIL, not an engine failure", () => {
    const response = validateWorkerRequest(request(encoded("<Document>")));
    expect(response.type).toBe("complete");
    if (response.type === "complete") expect(response.run.overallStatus).toBe("FAIL");
  });
  it("uses the decoded post-BOM string as the explorer coordinate source", () => {
    const body = validPain001.replace("pain.001.001.99", "pain.001.001.03");
    const encodedBody = new TextEncoder().encode(body);
    const bytes = new Uint8Array(encodedBody.length + 3);
    bytes.set([0xef, 0xbb, 0xbf]);
    bytes.set(encodedBody, 3);
    const response = validateWorkerRequest({ ...request(bytes.buffer), includeExplorer: true, snapshotId: 7 });
    expect(response.type).toBe("complete");
    if (response.type === "complete") {
      expect(response.source).toBe(body);
      expect(response.snapshotId).toBe(7);
      expect(response.explorerPending).toBe(true);
    }
  });
  it("categorizes engine exceptions without forwarding potentially sensitive text", () => {
    vi.mocked(validateSource).mockImplementationOnce(() => { throw new Error("PRIVATE-FILE-CONTENT"); });
    expect(validateWorkerRequest(request(encoded("test"))))
      .toEqual({ type: "error", code: "ENGINE_ERROR" });
  });
  it.each(["nacha-origination-public-2026", "nacha-origination-expanded-public-2026-r1"])(
    "rejects the retired NACHA profile %s before validation",
    packId => {
      expect(validateWorkerRequest(request(encoded("test"), packId))).toEqual({ type: "error", code: "PROFILE_UNAVAILABLE" });
      expect(validateSource).not.toHaveBeenCalled();
      expect(() => validateSource("test.ach", "test", { ...ORIGINATION_R2_PACK, id: packId }))
        .toThrow("The selected validation profile is not available.");
    },
  );
  it("validates NACHA in the worker and preserves a forbidden BOM for completed rejection", () => {
    const source = readFileSync(resolve(process.cwd(), "demo-files/nacha-expanded/mixed-entry-types-pass.ach"), "utf8");
    const response = validateWorkerRequest({ ...request(encoded(source), "nacha-origination-expanded-public-2026-r2"), fileName: "mixed.ach", includeExplorer: true, snapshotId: 9 });
    expect(response.type).toBe("complete");
    if (response.type === "complete") {
      expect(response.run.overallStatus).toBe("PASS");
      expect(response.source).toBe(source);
    }
    const withBom = validateWorkerRequest(request(encoded("\uFEFF" + source), "nacha-origination-expanded-public-2026-r2"));
    expect(withBom.type).toBe("complete");
    if (withBom.type === "complete") expect(withBom.run.overallStatus).toBe("FAIL");
  });

});

it("does not produce a NACHA verdict or exportable run above the decoded resource limit", () => {
  const response = validateWorkerRequest(request(encoded("9".repeat(MAX_DECODED_UNITS + 1)), "nacha-origination-expanded-public-2026-r2"));
  expect(response).toEqual({ type: "error", code: "RESOURCE_LIMIT" });
  expect(response).not.toHaveProperty("run");
});
