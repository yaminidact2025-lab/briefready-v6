import type { BriefAuditResult, ExtractedRequirement, Status } from "@/lib/schema";
import { stripTBC } from "@/lib/tbc";
import { verifyRequirements } from "@/lib/verifier";
import { scan } from "@/lib/scanner";

export const REPLY_MARKER = "\n\n[Client reply]\n";

/** Appends one reply. Existing text is untouched, so existing offsets stay valid. */
export function appendClientReply(source: string, reply: string): string {
  const text = reply.trim();
  if (!text) throw new Error("Client reply is empty.");
  return `${source}${REPLY_MARKER}${text}`;
}

export interface Segment { kind: "original" | "reply"; index: number; start: number; end: number; text: string }

/** Rebuilds the full source from the original message and each reply, with exact segment offsets. */
export function buildSource(base: string, replies: string[]): { source: string; segments: Segment[] } {
  let source = base;
  const segments: Segment[] = [{ kind: "original", index: 0, start: 0, end: base.length, text: base }];
  replies.forEach((r, i) => {
    const text = r.trim();
    source += REPLY_MARKER;
    const start = source.length;
    source += text;
    segments.push({ kind: "reply", index: i + 1, start, end: source.length, text });
  });
  return { source, segments };
}

export const segmentAt = (segments: Segment[], pos: number) => segments.find((s) => pos >= s.start && pos < s.end);

export interface Change { id: string; from: Status | "NEW"; to: Status; label: string }

export function diffAudits(before: BriefAuditResult | null, after: BriefAuditResult): Change[] {
  const prev = new Map((before?.requirements ?? []).map((r) => [r.id, r.status] as const));
  return after.requirements.flatMap((r) => {
    const from = prev.get(r.id) ?? "NEW";
    return from === r.status ? [] : [{ id: r.id, from, to: r.status, label: stripTBC(r.briefStatement) }];
  });
}

export interface Conflict { category: "budget" | "timeline"; current: string; proposed: string; replyIndex: number; message: string }

const norm = (s: string) => s.replace(/\s+/g, " ").trim().toLowerCase();

/**
 * Flags a reply that states a different budget or date than the brief keeps.
 * The heuristic keeps the FIRST match, so a correction does not replace the old value by itself.
 */
export function detectConflicts(audit: BriefAuditResult, segments: Segment[]): Conflict[] {
  const out: Conflict[] = [];
  const checks: { category: "budget" | "timeline"; scanType: string; noun: string }[] = [
    { category: "budget", scanType: "budget", noun: "a budget" },
    { category: "timeline", scanType: "date", noun: "a date" },
  ];
  for (const c of checks) {
    const current = audit.requirements.find((r) => r.category === c.category && r.status === "CONFIRMED");
    if (!current) continue;
    for (const seg of segments.filter((s) => s.kind === "reply")) {
      const m = scan(seg.text).find((x) => x.category === c.scanType);
      if (m && norm(m.text) !== norm(current.verbatimQuote)) {
        out.push({
          category: c.category, current: current.verbatimQuote, proposed: m.text, replyIndex: seg.index,
          message: `Reply ${seg.index} gives ${c.noun} "${m.text}", but the brief keeps "${current.verbatimQuote}". Check which one the client means before applying.`,
        });
        break;
      }
    }
  }
  return out;
}

/**
 * Joins source lines, analyses the joined text, verifies every quote against it,
 * and tags each requirement with the line it came from.
 */
export function reauditWithReplies(
  lines: { id: string; text: string }[],
  analyze: (text: string) => ExtractedRequirement[],
): { source: string; requirements: (ExtractedRequirement & { evidenceLineId?: string })[] } {
  let source = "";
  const spans: { id: string; start: number; end: number }[] = [];
  lines.forEach((l, i) => {
    if (i > 0) source += "\n\n";
    const start = source.length;
    source += l.text;
    spans.push({ id: l.id, start, end: source.length });
  });
  const { requirements } = verifyRequirements(source, analyze(source));
  return {
    source,
    requirements: requirements.map((r) => {
      if (r.status === "MISSING") return r;
      const line = spans.find((s) => r.startIndex >= s.start && r.startIndex < s.end);
      return { ...r, evidenceLineId: line?.id };
    }),
  };
}
