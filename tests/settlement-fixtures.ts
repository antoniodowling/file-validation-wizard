// Both retained manifests describe the original outcomes. R2 now treats the field as optional.
export function settlementExpectation(file: string) {
  if (file === "settlement-date-warning.ach") return { expectedStatus: "PASS", expectedRuleIds: [] };
  if (file === "settlement-date-invalid-fail.ach") {
    return { expectedStatus: "PASS_WITH_WARNINGS", expectedRuleIds: ["nacha.settlement-date"] };
  }
  return undefined;
}
