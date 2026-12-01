import { ORIGINATION_R2_PACK } from "./format-packs";
import { deriveOverallStatus } from "./outcome";
import type { ParserOutput } from "./parsers/iso";
import { result } from "./parsers/shared";
import { MAX_DECODED_UNITS, ResourceLimitError, UnsupportedInputError } from "./resource-policy";
import type { FormatPack, RuleResult, RunProvenance, ValidationRun } from "./types";

export function validateWithParser(
  fileName: string,
  source: string,
  pack: FormatPack,
  parse: (source: string, pack: FormatPack) => ParserOutput,
  provenanceFor: (pack: FormatPack) => RunProvenance,
): ValidationRun {
  if (!pack.enabled || !pack.version || !pack.identifiers ||
      (pack.parserKind === "NACHA_FIXED" && pack.id !== ORIGINATION_R2_PACK.id)) {
    throw new Error("The selected validation profile is not available.");
  }

  if (source.length > MAX_DECODED_UNITS) throw new ResourceLimitError();
  const provenance = provenanceFor(pack);
  let parsed: ParserOutput;
  try {
    parsed = parse(source, pack);
  } catch (error) {
    if (!(error instanceof UnsupportedInputError)) throw error;
    return Object.freeze({ fileName, formatId: pack.id, formatLabel: pack.label, version: pack.version, provenance,
      executionStatus: "UNSUPPORTED", executionReason: error.message, verdict: null, results: [], checks: provenance.coverage.map(rule => ({ ruleId: rule.id, state: "not-evaluated" as const, findingOrdinals: [] })),
      errorCount: 0, warningCount: 0, overallStatus: "UNSUPPORTED" });
  }
  const results: RuleResult[] = [...parsed.results];
  if (parsed.context) {
    for (const rule of pack.rules) {
      const evaluation = rule.evaluate(parsed.context);
      results.push(
        result(
          results.length,
          rule.id,
          evaluation.outcome,
          rule.field,
          evaluation.locator ?? rule.defaultLocator,
          evaluation.message ?? rule.description,
        ),
      );
    }
  }

  if (results.length > 5000) throw new ResourceLimitError();
  const frozenResults = Object.freeze(results.map((entry) => Object.freeze(entry)));
  const errorCount = frozenResults.filter((entry) => entry.outcome === "ERROR").length;
  const warningCount = frozenResults.filter((entry) => entry.outcome === "WARNING").length;
  return Object.freeze({
    provenance,
    ...(parsed.reportedDisposition ? { reportedDisposition: parsed.reportedDisposition } : {}),
    executionStatus: "COMPLETED",
    verdict: deriveOverallStatus(frozenResults) as "PASS" | "PASS_WITH_WARNINGS" | "FAIL",
    checks: provenance.coverage.map(rule => {
      const evaluated = frozenResults.filter(r => r.ruleId === rule.id);
      const incomplete = parsed.incompleteChecks?.find(check => check.ruleId === rule.id);
      return { ruleId: rule.id, state: evaluated.some(r => r.outcome !== "PASS") ? "failed" as const
        : incomplete || parsed.notEvaluated?.includes(rule.id) ? "not-evaluated" as const
        : evaluated.length ? "passed" as const
        : parsed.notApplicable?.includes(rule.id) ? "not-applicable" as const : "not-evaluated" as const,
        ...(incomplete ? { reason: incomplete.reason } : {}),
        findingOrdinals: evaluated.filter(r => r.outcome !== "PASS").map(r => r.ordinal) };
    }),
    fileName,
    formatId: pack.id,
    formatLabel: pack.label,
    version: pack.version,
    results: frozenResults,
    errorCount,
    warningCount,
    overallStatus: deriveOverallStatus(frozenResults),
  });
}
