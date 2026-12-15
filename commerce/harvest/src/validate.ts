/**
 * Lint per declared release. `validateAndLint` of @pagefront/lint-commerce
 * judges a document by the release its envelope declares: Layer 1 against
 * the schema that release bundles for the document's type, then Layer 2
 * with the rules that apply from that release. The harvester adds nothing
 * to that judgement; it folds the result into one verdict.
 */
import { validateAndLint, detectSheetType } from "@pagefront/lint-commerce";
import type { LintVerdict } from "./types.js";

export interface Verdict {
  verdict: LintVerdict;
  errors: number;
  warnings: number;
  /** The rule ids that fired, sorted, joined with a space; empty when none. */
  rules: string;
  /** Layer 1 messages, or the reason a document is no Feed; empty when valid. */
  reasons: string[];
}

/** True when the parsed document is a Pagefront file: an object carrying `$schema` and `data`. */
export function isPagefrontFile(doc: unknown): doc is { $schema: string; data: unknown; [k: string]: unknown } {
  return (
    typeof doc === "object" &&
    doc !== null &&
    !Array.isArray(doc) &&
    typeof (doc as { $schema?: unknown }).$schema === "string" &&
    typeof (doc as { data?: unknown }).data === "object"
  );
}

/**
 * The verdict on a parsed Feed. A document that is no Pagefront file, or a
 * Pagefront file of another type, is `invalid` with a reason; so is a Feed
 * that fails Layer 1. A Feed that passes Layer 1 is `errors`, `warnings` or
 * `clean` by its report's summary; info findings leave a Feed clean.
 */
export function verdictFor(doc: unknown, checkedAt: string): Verdict {
  if (!isPagefrontFile(doc)) return { verdict: "invalid", errors: 0, warnings: 0, rules: "", reasons: ["not a Pagefront file: no $schema and data"] };
  const type = detectSheetType(doc as Parameters<typeof detectSheetType>[0]);
  if (type !== "feed") return { verdict: "invalid", errors: 0, warnings: 0, rules: "", reasons: [`not a Feed: a ${type} document`] };
  const result = validateAndLint(doc, { checkedAt });
  if (result.layer === 1) {
    return {
      verdict: "invalid",
      errors: 0,
      warnings: 0,
      rules: "",
      reasons: result.schemaErrors.map((e) => `${e.instancePath === "" ? "(root)" : e.instancePath}: ${e.message}`),
    };
  }
  const { summary } = result.report;
  const verdict: LintVerdict = summary.errors > 0 ? "errors" : summary.warnings > 0 ? "warnings" : "clean";
  return { verdict, errors: summary.errors, warnings: summary.warnings, rules: [...summary.rules_fired].sort().join(" "), reasons: [] };
}
