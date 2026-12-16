import type { ExtractedRequirement } from "@/lib/schema";
import { lockTBC } from "@/lib/tbc";

export interface VerificationIssue { id: string; reason: string }

function quoteProblem(source: string, r: ExtractedRequirement): string | null {
  if (!r.verbatimQuote) return "No verbatim quote supplied.";
  if (r.startIndex >= r.endIndex || r.endIndex > source.length) return "Offsets out of range.";
  if (source.slice(r.startIndex, r.endIndex) !== r.verbatimQuote) {
    return source.includes(r.verbatimQuote) ? "Offsets do not match quote location." : "Quote not found in source.";
  }
  return null;
}

/**
 * Anti-hallucination layer. Proves only that a quote exists at the claimed offsets,
 * NOT that it supports the status. Human review remains required.
 */
export function verifyRequirements(source: string, reqs: ExtractedRequirement[]) {
  const issues: VerificationIssue[] = [];
  const requirements = reqs.map((r) => {
    let out = r;
    if (r.status !== "MISSING") {
      const problem = quoteProblem(source, r);
      if (problem) {
        issues.push({ id: r.id, reason: problem });
        out = {
          ...r, status: "MISSING", needsReview: true, verbatimQuote: "", startIndex: 0, endIndex: 0,
          ambiguityReason: `Verification failed: ${problem} (was ${r.status}).`,
        };
      }
    }
    return { ...out, briefStatement: lockTBC(out.briefStatement, out.status) };
  });
  return { requirements, issues };
}
