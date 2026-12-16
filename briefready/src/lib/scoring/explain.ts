import type { ExtractedRequirement, Status } from "@/lib/schema";
import { computeReadiness, DEFAULT_CONFIG, DIMENSIONS, type Dimension } from "@/lib/scoring";
import { segmentAt, type Segment } from "@/lib/reply";

export const DIM_LABEL: Record<Dimension, string> = {
  deliverables: "Deliverables",
  content_ownership: "Content ownership",
  timeline: "Timeline",
  acceptance_criteria: "Acceptance criteria",
  tech_stack: "Tech stack and hosting",
};

const ASK: Record<Dimension, string> = {
  deliverables: "Which specific features and screens are included?",
  content_ownership: "Who will provide the copy, images, logo and other assets?",
  timeline: "What exact calendar date must the project be delivered by?",
  acceptance_criteria: "How will we both know the project is complete?",
  tech_stack: "Which platforms must it support, and do you have hosting requirements?",
};

const RANK: Record<Status, number> = { CONFIRMED: 0, UNCLEAR: 1, MISSING: 2 };

export interface EvidenceItem { id: string; status: Status; quote: string; source: string; reason: string }

export interface DimensionRow {
  dimension: Dimension;
  label: string;
  status: Status;
  score: number;
  reason: string;
  question: string;
  evidence: EvidenceItem[];
}

export interface Explanation {
  score: number;
  uncapped: number;
  capped: boolean;
  capNote: string;
  rows: DimensionRow[];
}

function sourceLabel(r: ExtractedRequirement, segments?: Segment[]): string {
  if (r.status === "MISSING" || !r.verbatimQuote) return "No evidence";
  const seg = segments ? segmentAt(segments, r.startIndex) : undefined;
  if (!seg) return "Source";
  return seg.kind === "original" ? "Original message" : `Client reply ${seg.index}`;
}

/** Same score as computeReadiness, plus a reason, evidence and a client question per dimension. */
export function explainScore(reqs: ExtractedRequirement[], segments?: Segment[]): Explanation {
  const rd = computeReadiness(reqs);
  const rows: DimensionRow[] = DIMENSIONS.map((d) => {
    const items = reqs.filter((r) => r.category === d);
    const status: Status = items.length ? [...items].sort((a, b) => RANK[a.status] - RANK[b.status]).at(-1)!.status : "MISSING";
    const worst = items.find((i) => i.status === status);
    const label = DIM_LABEL[d];
    const quote = worst?.verbatimQuote ?? "";
    const reason =
      status === "CONFIRMED" ? (quote ? `Client said: "${quote}"` : `${label} is confirmed in the message.`)
      : status === "UNCLEAR" ? `Unclear${quote ? `: "${quote}"` : ""}. ${worst?.ambiguityReason ?? ""}`.trim()
      : `The message says nothing about ${label.toLowerCase()}.`;
    const evidence: EvidenceItem[] = items.map((r) => ({
      id: r.id,
      status: r.status,
      quote: r.verbatimQuote,
      source: sourceLabel(r, segments),
      reason: r.ambiguityReason || (r.status === "CONFIRMED" ? "Stated explicitly." : r.status === "UNCLEAR" ? "Vague or incomplete." : "Not stated."),
    }));
    return {
      dimension: d, label, status, score: rd.dimensions[d], reason,
      question: status === "CONFIRMED" ? "" : ASK[d],
      evidence,
    };
  });
  const capNote = rd.capped
    ? `Score capped from ${rd.uncapped} to ${rd.score}: ${rd.blockingIssues.map((b) => {
        const cap = b.status === "MISSING" ? DEFAULT_CONFIG.missingCap : DEFAULT_CONFIG.unclearCap;
        return `${DIM_LABEL[b.dimension]} is ${b.status.toLowerCase()} (cap ${cap})`;
      }).join("; ")}. A missing or unclear blocking dimension limits the score however strong the others are.`
    : "";
  return { score: rd.score, uncapped: rd.uncapped, capped: rd.capped, capNote, rows };
}
