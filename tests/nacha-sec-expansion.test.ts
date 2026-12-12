import { readFileSync } from "node:fs";
import { describe, it, expect } from "vitest";
import { findEnabledFormatPack } from "../src/format-packs";
import { validateSource } from "../src/validation";

const pack = findEnabledFormatPack("nacha-origination-expanded-public-2026-r2")!;
const cases: readonly (readonly [string, readonly string[]])[] = [
  [
    "cie-pass",
    []
  ],
  [
    "cie-missing-payer-id",
    [
      "nacha.cie-identification"
    ]
  ],
  [
    "arc-pass",
    []
  ],
  [
    "arc-missing-serial",
    [
      "nacha.check-serial"
    ]
  ],
  [
    "boc-pass",
    []
  ],
  [
    "boc-over-limit",
    [
      "nacha.check-amount-limit"
    ]
  ],
  [
    "pop-pass",
    []
  ],
  [
    "pop-missing-state",
    [
      "nacha.pop-terminal"
    ]
  ],
  [
    "iat-pass",
    []
  ],
  [
    "iat-prenote-pass",
    []
  ],
  [
    "iat-gl-credit-pass",
    []
  ],
  [
    "iat-optional-addenda-pass",
    []
  ],
  [
    "iat-missing-mandatory-addenda",
    [
      "nacha.addenda-count"
    ]
  ],
  [
    "iat-count-mismatch",
    [
      "nacha.addenda-count"
    ]
  ],
  [
    "iat-wrong-addenda-order",
    [
      "nacha.addenda-type"
    ]
  ],
  [
    "iat-wrong-addenda-link",
    [
      "nacha.addenda-link"
    ]
  ],
  [
    "iat-missing-originator-name",
    [
      "nacha.iat-addenda-fields"
    ]
  ],
  [
    "iat-invalid-currency",
    [
      "nacha.iat-header"
    ]
  ],
  [
    "iat-blank-account",
    [
      "nacha.entry-required"
    ]
  ],
  [
    "mixed-ten-sec-pass",
    []
  ],
  [
    "mixed-ten-sec-iat-count-fail",
    [
      "nacha.addenda-count"
    ]
  ],
  ["iat-wrong-correspondent-sequence", ["nacha.addenda-sequence"]],
  ["iat-return-code-fail", ["nacha.transaction-code"]]
];
describe("NACHA SEC expansion", () => {
  for (const [name, errors] of cases) {
    it(name, () => {
      const source = readFileSync(`docs/test-files/issue-75/${name}.ach`, "utf8");
      const run = validateSource(`${name}.ach`, source, pack);
      expect(run.executionStatus).toBe("COMPLETED");
      expect(run.verdict).toBe(errors.length ? "FAIL" : "PASS");
      expect([...new Set(run.results.filter(r => r.outcome === "ERROR").map(r => r.ruleId))].sort()).toEqual([...errors].sort());
      expect(run.warningCount).toBe(0);
    });
  }
});
