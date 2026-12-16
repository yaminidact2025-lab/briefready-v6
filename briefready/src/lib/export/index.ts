import type { ExtractedRequirement, PrioritizedQuestion } from "@/lib/schema";
import { computeReadiness } from "@/lib/scoring";
import { lockTBC, stripTBC } from "@/lib/tbc";
import { renderBriefMarkdown } from "@/lib/brief";

export type DocKind = "brief" | "questions" | "checklist" | "readiness";

export interface ExportState {
  source: string;
  requirements: ExtractedRequirement[];
  edits: Record<string, string>;
  checklist: Record<string, boolean>;
  questions: PrioritizedQuestion[];
}

/** Single source of truth for every export. TBC labels are re-applied here. */
export function buildDoc(kind: DocKind, s: ExportState): string {
  if (kind === "brief") return renderBriefMarkdown(s.source, s.requirements, s.edits);
  if (kind === "questions") {
    return `# Questions for client\n\n${s.questions.map((q) => `- **${q.priority}** ${q.question}\n  - Why: ${q.reason}`).join("\n")}`;
  }
  if (kind === "checklist") {
    const rows = s.requirements.filter((r) => r.category !== "references").map((r) => {
      const done = s.checklist[r.id] ?? r.status === "CONFIRMED";
      return `- [${done ? "x" : " "}] ${lockTBC(s.edits[r.id] ?? stripTBC(r.briefStatement), r.status)}`;
    });
    return `# Deliverables checklist\n\n${rows.join("\n")}`;
  }
  const rep = computeReadiness(s.requirements);
  return `# Readiness report\n\n**Score: ${rep.score}/100**${rep.capped ? ` (capped from ${rep.uncapped} by blocking issues)` : ""}\n\n${Object.entries(rep.dimensions).map(([k, v]) => `- ${k.replace(/_/g, " ")}: ${v}`).join("\n")}\n\nConfirmed: ${rep.counts.CONFIRMED} · Unclear: ${rep.counts.UNCLEAR} · Missing: ${rep.counts.MISSING}\n\n## Blocking issues\n\n${rep.blockingIssues.map((b) => `- ${b.dimension.replace(/_/g, " ")}: ${b.status}`).join("\n") || "- None"}`;
}

/** Plain text for Slack-style or any plain paste. */
export const toPlainText = (md: string) =>
  md.replace(/^#{1,6}\s*/gm, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/^> ?/gm, "");

/** Slack mrkdwn: *bold*, bullets as •. */
export const toSlack = (md: string) =>
  md.replace(/^#{1,6} (.*)$/gm, "*$1*").replace(/\*\*(.+?)\*\*/g, "*$1*").replace(/^(\s*)- /gm, "$1• ").replace(/^> ?(.*)$/gm, "> $1");

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const inline = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");

/** HTML for rich-text paste into Gmail or Google Docs. */
export function toHtml(md: string): string {
  const out: string[] = [];
  let list = false;
  const close = () => { if (list) { out.push("</ul>"); list = false; } };
  for (const raw of md.split("\n")) {
    const li = /^\s*- (.*)$/.exec(raw);
    const h = /^(#{1,6}) (.*)$/.exec(raw);
    const q = /^> ?(.*)$/.exec(raw);
    if (li) { if (!list) { out.push("<ul>"); list = true; } out.push(`<li>${inline(li[1])}</li>`); continue; }
    close();
    if (h) out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`);
    else if (q) out.push(`<blockquote>${inline(q[1])}</blockquote>`);
    else if (raw.trim()) out.push(`<p>${inline(raw)}</p>`);
  }
  close();
  return out.join("\n");
}

/** Browser only. Uses the same text as the other exports, so TBC labels are kept. */
export async function toPdf(md: string, filename = "brief.pdf") {
  const { jsPDF } = await import("jspdf");
  const pdf = new jsPDF();
  const lines = pdf.splitTextToSize(toPlainText(md), 180);
  let y = 15;
  for (const l of lines) {
    if (y > 280) { pdf.addPage(); y = 15; }
    pdf.text(l, 15, y);
    y += 6;
  }
  pdf.save(filename);
}
