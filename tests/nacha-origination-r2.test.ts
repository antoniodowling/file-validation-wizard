import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { ORIGINATION_R2_PACK as pack } from "../src/format-packs";
import { parseNacha, NACHA_ORIGINATION_R2_RULE_IDS } from "../src/parsers/nacha";
import { originationR2CoverageFor } from "../src/nacha-origination-r2-coverage";
import { buildNacha, field } from "./nacha-builder";
const source = (sec = "CCD", code = "22", description = "HCCLAIMPMT", payload: string | null = "TRN*1*TRACE*COMPANY~") => {
  const rows = buildNacha([{ sec, codes: [code], amounts: [code === "23" ? 0n : 12345n], addenda: [payload === null ? 0 : 1], ...(code === "23" ? { service: "220" } : {}) }]);
  rows[1] = field(rows[1]!, 54, 63, description.padEnd(10));
  if (payload !== null) rows[3] = field(rows[3]!, 4, 83, payload.padEnd(80));
  return rows.join("\n");
};
const state = (text: string, id: string) => parseNacha(text, pack).results.find(result => result.ruleId === `nacha.${id}`)?.outcome;
describe("origination r2 declarations", () => {
  it("covers exactly the 51 parser checks and the configured source check", () => {
    const ids = originationR2CoverageFor(pack).map(rule => rule.id);
    expect(ids).toHaveLength(52);
    expect(new Set(ids).size).toBe(52);
    expect(new Set(ids)).toEqual(new Set([...NACHA_ORIGINATION_R2_RULE_IDS, ...pack.rules.map(rule => rule.id)]));
  });
  it("accepts declared healthcare CCD with a whole TRN and preserves payload padding", () => {
    const text = source();
    expect(text.split("\n")[3]!.slice(3, 83)).toBe("TRN*1*TRACE*COMPANY~".padEnd(80));
    expect(parseNacha(text, pack).results.every(result => result.outcome === "PASS")).toBe(true);
    expect(state(text, "healthcare-trn")).toBe("PASS");
    expect(state(source("CCD", "22", "HCCLAIMPMT", "TRN*1*TRACE*COMPANY*EXTRA~"), "healthcare-trn")).toBe("PASS");
  });
  it("requires live healthcare addenda, while prenotes need neither addenda nor TRN", () => {
    expect(state(source("CCD", "22", "HCCLAIMPMT", null), "healthcare-addenda")).toBe("ERROR");
    const prenote = parseNacha(source("CCD", "23", "HCCLAIMPMT", null), pack);
    expect(prenote.results.every(result => result.outcome === "PASS")).toBe(true);
    expect(prenote.notApplicable).toContain("nacha.healthcare-addenda");
    expect(prenote.notApplicable).toContain("nacha.healthcare-trn");
  });
  it("rejects malformed or extra TRN segments without treating them as a full 835", () => {
    for (const payload of ["TRN*1*TRACE*COMPANY", "TRN*1**COMPANY~", "TRN*1*TRACE*~", "TRN*1* *COMPANY~", "TRN*2*TRACE*COMPANY~", "trn*1*TRACE*COMPANY~", "TRN*1*TRACE*COMPANY~NTE*X~"])
      expect(state(source("CCD", "22", "HCCLAIMPMT", payload), "healthcare-trn"), payload).toBe("ERROR");
  });
  it("checks uppercase standardized fields and admits discretionary uppercase payroll suffixes", () => {
    for (const [sec, code, description] of [["PPD", "22", "payroll"], ["WEB", "27", "purchase"], ["CCD", "22", "hcclaimpmt"], ["CCD", "22", "reversal"]])
      expect(state(source(sec, code, description, null), "description-case")).toBe("ERROR");
    for (const description of ["PAYROLL", "PAYROLL424", "PAYROLLEMP"])
      expect(state(source("PPD", "22", description, null), "description-case")).toBe("PASS");
    for (const description of ["acctverify", "retry pymt", "return fee", "reclaim", "nonsettled", "autoenroll", "redepcheck", "no check"])
      expect(state(source("CCD", "22", description, null), "description-case")).toBe("ERROR");
    expect(state(source("PPD", "22", "PAYROLLemp", null), "description-case")).toBe("ERROR");
    expect(state(source("PPD", "22", "XXPAYROLL", null), "description-case")).toBe("ERROR");
    expect(parseNacha(source("CCD", "22", "Gas bill", null), pack).notApplicable).toContain("nacha.description-case");
  });
  it("checks declared SEC/direction without claiming purpose or TEL authorization", () => {
    for (const [sec, code, description] of [["CCD", "22", "PAYROLL"], ["PPD", "27", "PAYROLL"], ["PPD", "27", "PURCHASE"], ["WEB", "22", "PURCHASE"], ["PPD", "22", "HCCLAIMPMT"]])
      expect(state(source(sec, code, description, null), "description-sec")).toBe("ERROR");
    for (const sec of ["WEB", "TEL"]) expect(state(source(sec, "27", "PURCHASE", null), "description-sec")).toBe("PASS");
  });
  it("suppresses TRN evaluation on unknown transaction/addenda prerequisites", () => {
    const rows = source().split("\n"); rows[3] = field(rows[3]!, 2, 3, "99");
    const result = parseNacha(rows.join("\n"), pack);
    expect(result.results.some(rule => rule.ruleId === "nacha.healthcare-trn")).toBe(false);
    expect(result.notApplicable).not.toContain("nacha.healthcare-trn");
    const unknown = source().split("\n"); unknown[2] = field(unknown[2]!, 2, 3, "99");
    const unknownResult = parseNacha(unknown.join("\n"), pack);
    for (const id of ["healthcare-addenda", "healthcare-trn"]) {
      expect(unknownResult.results.some(rule => rule.ruleId === `nacha.${id}`)).toBe(false);
      expect(unknownResult.notApplicable).not.toContain(`nacha.${id}`);
    }
    const badIndicator = source().split("\n"); badIndicator[2] = field(badIndicator[2]!, 79, 79, "0");
    expect(state(badIndicator.join("\n"), "healthcare-addenda")).toBe("ERROR");
  });
  it("preserves source-gated payload and account behavior", () => {
    for (const name of ["ctx-edifact-unsupported", "web-loan-unsupported"])
      expect(() => parseNacha(readFileSync(`demo-files/nacha-expanded/${name}.ach`, "utf8"), pack)).toThrow(/source|qualif/i);
  });
});

it("preserves healthcare occurrences while marking unknown prerequisites incomplete", () => {
  const rows = buildNacha([{ sec: "CCD", codes: ["22", "99"], amounts: [1n, 1n], addenda: [1, 1] }]);
  rows[1] = field(rows[1]!, 54, 63, "HCCLAIMPMT");
  rows[3] = field(rows[3]!, 4, 83, "TRN*1*TRACE*COMPANY~".padEnd(80));
  rows[5] = field(rows[5]!, 4, 83, "TRN*1*TRACE*COMPANY~".padEnd(80));
  const output = parseNacha(rows.join("\n"), pack);
  for (const id of ["healthcare-addenda", "healthcare-trn"]) {
    expect(output.results.some(result => result.ruleId === `nacha.${id}` && result.outcome === "PASS")).toBe(true);
    expect(output.incompleteChecks?.some(check => check.ruleId === `nacha.${id}` && check.reason.length > 0)).toBe(true);
    expect(output.notApplicable).not.toContain(`nacha.${id}`);
  }
});

describe("PAYROLL descriptor service-class direction (#68)", () => {
  it.each([
    { sec: "PPD", service: "200", codes: ["22", "27"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "200", codes: ["27", "22"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "200", codes: ["27"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "200", codes: ["22"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "200", codes: ["37"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "220", codes: ["22"], descriptor: "PASS", direction: "PASS" },
    { sec: "PPD", service: "220", codes: ["27"], descriptor: "ERROR", direction: "ERROR" },
    { sec: "PPD", service: "225", codes: ["27"], descriptor: "ERROR", direction: "PASS" },
    { sec: "PPD", service: "225", codes: ["22"], descriptor: "PASS", direction: "ERROR" },
    { sec: "CCD", service: "200", codes: ["27", "22"], descriptor: "ERROR", direction: "PASS" },
    { sec: "WEB", service: "200", codes: ["27"], descriptor: "ERROR", direction: "PASS" },
  ])("checks $sec/$service with $codes independently", ({ sec, service, codes, descriptor, direction }) => {
    const rows = buildNacha([{ sec, service, codes }]);
    rows[1] = field(rows[1]!, 54, 63, "PAYROLL   ");
    const output = parseNacha(rows.join("\n"), pack);
    const declared = output.results.find(result => result.ruleId === "nacha.description-sec");
    expect(declared?.outcome).toBe(descriptor);
    expect(output.results.find(result => result.ruleId === "nacha.sec-transaction")?.outcome).toBe(direction);
    if (descriptor === "ERROR") {
      expect(declared?.message).toContain("Declared PAYROLL uses PPD; service class 200 permits both credits and debits.");
      expect(declared?.locator).toBe("Record 3 / Columns 2-3");
    }
    if (descriptor === "PASS" && direction === "PASS") {
      expect(output.results.filter(result => result.outcome !== "PASS")).toEqual([]);
    }
  });

  it("does not change PURCHASE validation in service class 200", () => {
    for (const [sec, code, expected] of [
      ["WEB", "27", "PASS"], ["TEL", "27", "PASS"],
      ["WEB", "22", "ERROR"], ["PPD", "27", "ERROR"],
    ]) {
      const rows = buildNacha([{ sec, service: "200", codes: [code!] }]);
      rows[1] = field(rows[1]!, 54, 63, "PURCHASE  ");
      expect(state(rows.join("\n"), "description-sec")).toBe(expected);
    }
  });

  it("does not turn an unknown PAYROLL transaction type into a descriptor PASS", () => {
    const rows = buildNacha([{ sec: "PPD", service: "200", codes: ["22"] }]);
    rows[1] = field(rows[1]!, 54, 63, "PAYROLL   ");
    rows[2] = field(rows[2]!, 2, 3, "99");
    const output = parseNacha(rows.join("\n"), pack);
    expect(output.results.find(result => result.ruleId === "nacha.transaction-code")?.outcome).toBe("ERROR");
    expect(output.results.some(result => result.ruleId === "nacha.description-sec")).toBe(false);
    expect(output.incompleteChecks?.some(check => check.ruleId === "nacha.description-sec")).toBe(true);
  });
});
