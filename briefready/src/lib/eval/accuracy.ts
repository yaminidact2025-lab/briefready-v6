import type { Category, Status } from "@/lib/schema";

export interface EvalCase { message: string; expected: Partial<Record<Category, Status>> }

export interface AccuracyReport {
  total: number;
  correct: number;
  percent: number;
  byCategory: Partial<Record<Category, { total: number; correct: number }>>;
  failures: string[];
}

/**
 * Compares analyzer output with hand-labelled expectations.
 * Uses the FIRST requirement per category, which is what the Studio shows.
 * (A Map built from an array keeps the LAST value, which would measure a different thing.)
 */
export function accuracy(
  cases: EvalCase[],
  analyze: (text: string) => { category: Category; status: Status }[],
): AccuracyReport {
  let total = 0;
  let correct = 0;
  const byCategory: AccuracyReport["byCategory"] = {};
  const failures: string[] = [];

  cases.forEach((c, i) => {
    const got = new Map<Category, Status>();
    for (const r of analyze(c.message)) if (!got.has(r.category)) got.set(r.category, r.status);

    for (const [cat, expected] of Object.entries(c.expected) as [Category, Status | undefined][]) {
      if (!expected) continue;
      total++;
      const actual = got.get(cat) ?? "MISSING";
      const bucket = (byCategory[cat] ??= { total: 0, correct: 0 });
      bucket.total++;
      if (actual === expected) {
        correct++;
        bucket.correct++;
      } else {
        failures.push(`case ${i + 1} ${cat}: expected ${expected}, got ${actual}`);
      }
    }
  });

  return { total, correct, percent: total ? Math.round((correct / total) * 100) : 0, byCategory, failures };
}
