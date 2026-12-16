import { BriefAuditResultSchema, TBC, type BriefAuditResult, type Category, type ExtractedRequirement } from "@/lib/schema";
import { runHeuristic } from "@/lib/heuristic";
import { verifyRequirements } from "@/lib/verifier";
import { computeReadiness } from "@/lib/scoring";
import { composeQuestions } from "@/lib/questions";
import { lockTBC, stripTBC } from "@/lib/tbc";

export const SECTIONS: { title: string; cats: Category[] }[] = [
  { title: "Confirmed deliverables and scope", cats: ["deliverables", "visual_style"] },
  { title: "Content ownership", cats: ["content_ownership"] },
  { title: "Timeline", cats: ["timeline"] },
  { title: "Acceptance criteria", cats: ["acceptance_criteria"] },
  { title: "Technology stack and hosting", cats: ["tech_stack"] },
  { title: "Budget", cats: ["budget"] },
  { title: "References", cats: ["references"] },
];

export const sectionFor = (c: Category): string => SECTIONS.find((s) => s.cats.includes(c))?.title ?? "Other";

/** Text shown in the SOW line. Edits replace the wording; the TBC label is always re-applied. */
export function lineText(r: ExtractedRequirement, edits: Record<string, string>): string {
  return lockTBC(edits[r.id] ?? stripTBC(r.briefStatement), r.status);
}

export function renderBriefMarkdown(source: string, reqs: ExtractedRequirement[], edits: Record<string, string>): string {
  const md: string[] = ["# Statement of work", `## Project overview\n\n> ${source.trim().replace(/\n/g, "\n> ")}`];
  for (const s of SECTIONS) {
    const rs = reqs.filter((r) => s.cats.includes(r.category) && !(r.category === "budget" && r.status === "MISSING"));
    if (!rs.length) continue;
    md.push(`## ${s.title}\n\n${rs.map((r) => `- ${lineText(r, edits)}`).join("\n")}`);
  }
  const pending = reqs.filter((r) => r.status !== "CONFIRMED");
  md.push(`## Pending clarifications\n\n${pending.length ? pending.map((r) => `- [ ] ${stripTBC(r.briefStatement)} ${TBC}`).join("\n") : "- None"}`);
  return md.join("\n\n");
}

function dedupeIds(reqs: ExtractedRequirement[]): ExtractedRequirement[] {
  const seen = new Map<string, number>();
  return reqs.map((r) => {
    const n = seen.get(r.id) ?? 0;
    seen.set(r.id, n + 1);
    return n ? { ...r, id: `${r.id}-${n}` } : r;
  });
}

/** Full audit. Pass `extra` to use AI-produced requirements; they are still verified. */
export function audit(source: string, extra?: ExtractedRequirement[]): BriefAuditResult {
  const { requirements } = verifyRequirements(source, dedupeIds(extra ?? runHeuristic(source)));
  const r = computeReadiness(requirements);
  return BriefAuditResultSchema.parse({
    readinessScore: r.score,
    originalRequest: source,
    requirements,
    deliverablesChecklist: requirements
      .filter((q) => q.category !== "references")
      .map((q) => ({ id: q.id, label: stripTBC(q.briefStatement), done: q.status === "CONFIRMED" })),
    prioritizedQuestions: composeQuestions(requirements),
    editableBriefMarkdown: renderBriefMarkdown(source, requirements, {}),
  });
}
