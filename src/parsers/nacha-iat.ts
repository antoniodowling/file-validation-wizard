import { ACH_ENTRY_TYPES, type AchEntryType } from "./nacha-entry-types";
import { number, slice, type RecordRow } from "./fixed-record";

type IatCheckId = "iat-header" | "iat-addenda-fields" | "addenda-count" | "addenda-type" | "addenda-sequence" | "addenda-link";
type IatCheck = (id: IatCheckId, ok: boolean, field: string, message: string, row: RecordRow, from: number, to: number) => void;

// Nacha IAT FAQs: monetary/prenote checking, savings, GL and loan; remittance only checking/savings.
// Keep this mapping local to IAT so existing domestic transaction-code rules do not change.
const IAT_TYPES: Readonly<Record<string, AchEntryType>> = Object.freeze({
  ...ACH_ENTRY_TYPES,
  "42": { direction: "credit", kind: "monetary", loan: false },
  "47": { direction: "debit", kind: "monetary", loan: false },
  "43": { direction: "credit", kind: "prenote", loan: false },
  "48": { direction: "debit", kind: "prenote", loan: false },
});
export function iatEntryType(code: string): AchEntryType | undefined {
  return code === "54" ? undefined : IAT_TYPES[code];
}

export function validateIatHeader(row: RecordRow, check: IatCheck): void {
  check("iat-header", ["FF", "FV", "VF"].includes(slice(row, 21, 22)), "IAT foreign exchange indicator", "IAT foreign exchange indicator must be FF, FV, or VF.", row, 21, 22);
  check("iat-header", ["1", "2", "3"].includes(slice(row, 23, 23)), "IAT foreign exchange reference indicator", "IAT foreign exchange reference indicator must be 1, 2, or 3.", row, 23, 23);
  check("iat-header", /^[A-Z]{2}$/.test(slice(row, 39, 40)), "IAT destination country", "IAT destination country code must contain two uppercase letters.", row, 39, 40);
  check("iat-header", !!slice(row, 41, 50).trim(), "IAT originator identification", "IAT originator identification must be populated.", row, 41, 50);
  for (const [from, to] of [[64, 66], [67, 69]] as const) {
    check("iat-header", /^[A-Z]{3}$/.test(slice(row, from, to)), "IAT currency code", "IAT currency code must contain three uppercase letters.", row, from, to);
  }
}

// Mandatory fields only; do not enforce optional bank-specific data, foreign
// account formats, or reserved positions reallocated by the March 2027 rules.
const REQUIRED_FIELDS: Readonly<Record<string, readonly (readonly [number, number, string])[]>> = {
  "10": [[4, 6, "Transaction type"], [47, 81, "Receiver name"]],
  "11": [[4, 38, "Originator name"], [39, 73, "Originator address"]],
  "12": [[4, 38, "Originator city"], [39, 73, "Originator country/postal code"]],
  "13": [[4, 38, "Originating financial institution name"], [39, 40, "Identification qualifier"], [41, 74, "Institution identification"], [75, 77, "Branch country"]],
  "14": [[4, 38, "Receiving financial institution name"], [39, 40, "Identification qualifier"], [41, 74, "Institution identification"], [75, 77, "Branch country"]],
  "15": [[19, 53, "Receiver address"]],
  "16": [[4, 38, "Receiver city"], [39, 73, "Receiver country/postal code"]],
  "18": [[4, 38, "Correspondent institution name"], [39, 40, "Identification qualifier"], [41, 74, "Institution identification"], [75, 77, "Branch country"]],
};
const MANDATORY = ["10", "11", "12", "13", "14", "15", "16"];
export function validateIatAddenda(entry: RecordRow, rows: readonly RecordRow[], check: IatCheck, incomplete: (id: IatCheckId, reason: string) => void): void {
  check("addenda-count", rows.length >= 7 && rows.length <= 12 && number(slice(entry, 13, 16)) === BigInt(rows.length), "IAT addenda count", "IAT requires 7 to 12 addenda records. The declared count must equal the following addenda records.", entry, 13, 16);
  if (rows.length < 7) {
    incomplete("addenda-type", "At least one IAT mandatory addenda record is missing.");
    incomplete("iat-addenda-fields", "Missing IAT mandatory addenda prevents checking all required fields.");
  }
  let remittanceCount = 0;
  let correspondentCount = 0;
  for (const [index, row] of rows.entries()) {
    const type = slice(row, 2, 3);
    const correctType = index < MANDATORY.length ? type === MANDATORY[index] : type === "17" || type === "18";
    check("addenda-type", correctType, "IAT addenda type", index < MANDATORY.length
      ? "IAT mandatory addenda types 10 through 16 must appear once each, in order."
      : "After mandatory IAT addenda, only types 17 and 18 are allowed.", row, 2, 3);
    if (![...MANDATORY, "17", "18"].includes(type)) {
      incomplete("iat-addenda-fields", "An unrecognized IAT addenda type has no applicable field layout.");
      incomplete("addenda-link", "An unrecognized IAT addenda type has no applicable linkage layout.");
      incomplete("addenda-sequence", "An unrecognized IAT addenda type prevents complete sequence evaluation.");
      continue;
    }
    for (const [from, to, field] of REQUIRED_FIELDS[type] ?? []) {
      check("iat-addenda-fields", !!slice(row, from, to).trim(), field, "Populate the required IAT addenda field.", row, from, to);
    }
    if (type === "10") check("iat-addenda-fields", /^\d{18}$/.test(slice(row, 7, 24)), "IAT foreign payment amount", "IAT foreign payment amount must contain 18 digits.", row, 7, 24);
    if (type === "17") {
      remittanceCount++;
      check("addenda-count", remittanceCount <= 2, "IAT remittance addenda count", "IAT permits at most two type-17 addenda records.", row, 2, 3);
      check("addenda-sequence", number(slice(row, 84, 87)) === BigInt(remittanceCount), "IAT remittance sequence", "IAT type-17 addenda sequence must begin at 0001 and increase consecutively.", row, 84, 87);
    }
    if (type === "18") {
      correspondentCount++;
      check("addenda-sequence", number(slice(row, 84, 87)) === BigInt(correspondentCount), "IAT correspondent sequence", "IAT type-18 addenda sequence must begin at 0001 and increase consecutively.", row, 84, 87);
    }
    check("addenda-link", /^\d{7}$/.test(slice(row, 88, 94)) && slice(row, 88, 94) === slice(entry, 88, 94), "IAT addenda entry sequence", "IAT addenda entry sequence must match the final seven digits of the preceding entry trace.", row, 88, 94);
  }
}
