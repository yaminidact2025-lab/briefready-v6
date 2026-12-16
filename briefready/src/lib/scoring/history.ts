import type { BriefAuditResult } from "@/lib/schema";
import { computeReadiness } from "@/lib/scoring";

export interface HistoryPoint { label: string; score: number; dims: Record<string, number> }

const BUDGET_POINTS = { CONFIRMED: 100, UNCLEAR: 40, MISSING: 0 } as const;

/** Snapshot of one audit: overall score, the five scored dimensions and budget (status-based). */
export function historyPoint(label: string, a: BriefAuditResult): HistoryPoint {
  const rd = computeReadiness(a.requirements);
  const budget = a.requirements.find((r) => r.category === "budget");
  return {
    label,
    score: a.readinessScore,
    dims: { ...rd.dimensions, budget: budget ? BUDGET_POINTS[budget.status] : 0 },
  };
}
