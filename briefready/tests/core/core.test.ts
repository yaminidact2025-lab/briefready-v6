import { describe, it, expect, beforeEach } from "vitest";
import { scan } from "@/lib/scanner";
import { verifyRequirements } from "@/lib/verifier";
import { computeReadiness } from "@/lib/scoring";
import { audit, renderBriefMarkdown } from "@/lib/brief";
import { buildDoc, toSlack, toPlainText, toHtml } from "@/lib/export";
import { composeMessage } from "@/lib/questions";
import { parseAiRequirements } from "@/lib/ai";
import { appendClientReply, buildSource, detectConflicts, diffAudits } from "@/lib/reply";
import { ndaWarning } from "@/lib/privacy";
import { useBrief } from "@/store/brief-store";
import { TBC } from "@/lib/schema";

const UBER = "Need an app like Uber. Make it pop. Need it by Friday. Budget is around 5k.";

describe("scanner", () => {
  const ms = scan(UBER);
  const get = (c: string) => ms.find((m) => m.category === c)!;
  it("detects worked example", () => {
    expect(get("relative_deadline").text).toMatch(/Friday/);
    expect(get("budget").text).toBe("around 5k");
    expect(get("ambiguity").text).toBe("pop");
    expect(get("scope_reference").text).toBe("like Uber");
  });
  it("offsets are exact", () => { for (const m of ms) expect(UBER.slice(m.startIndex, m.endIndex)).toBe(m.text); });
  it.each([
    ["Launch on 2026-03-14", "date", "2026-03-14"],
    ["Due March 5th, 2026", "date", "March 5th, 2026"],
    ["Budget $2,500", "budget", "$2,500"],
    ["See https://x.com/a?b=1 now", "url", "https://x.com/a?b=1"],
    ["use brief.pdf", "file_reference", "brief.pdf"],
    ["a 5-page site", "page_count", "5-page"],
    ["12 screens", "screen_count", "12 screens"],
    ["Needs to be modern and user-friendly", "ambiguity", "modern"],
    ["in 2 weeks", "relative_deadline", "in 2 weeks"],
  ])("%s", (src, cat, text) => { expect(scan(src).some((m) => m.category === cat && m.text === text)).toBe(true); });
  it("handles whitespace offsets", () => {
    const s = "  \n\t Need  it ASAP\r\n  ";
    for (const m of scan(s)) expect(s.slice(m.startIndex, m.endIndex)).toBe(m.text);
  });
});

describe("verifier", () => {
  const base = { id: "a", status: "CONFIRMED" as const, category: "budget" as const, ambiguityReason: "", briefStatement: "x" };
  const start = UBER.indexOf("around 5k");
  it("passes valid quote", () => {
    expect(verifyRequirements(UBER, [{ ...base, verbatimQuote: "around 5k", startIndex: start, endIndex: start + 9 }]).issues).toHaveLength(0);
  });
  it("downgrades invented quote", () => {
    const r = verifyRequirements(UBER, [{ ...base, verbatimQuote: "React app", startIndex: 0, endIndex: 9 }]);
    expect(r.requirements[0].status).toBe("MISSING");
    expect(r.requirements[0].needsReview).toBe(true);
  });
  it("downgrades wrong offsets", () => {
    expect(verifyRequirements(UBER, [{ ...base, verbatimQuote: "around 5k", startIndex: 0, endIndex: 9 }]).issues).toHaveLength(1);
  });
  it("downgrades empty quote on CONFIRMED", () => {
    expect(verifyRequirements(UBER, [{ ...base, verbatimQuote: "", startIndex: 0, endIndex: 0 }]).requirements[0].status).toBe("MISSING");
  });
});

describe("audit worked example", () => {
  const r = audit(UBER);
  const st = (c: string) => r.requirements.filter((x) => x.category === c).map((x) => x.status);
  it("classifies", () => {
    expect(st("budget")).toEqual(["CONFIRMED"]);
    expect(st("timeline")).toEqual(["UNCLEAR"]);
    expect(st("deliverables")).toEqual(["UNCLEAR"]);
    expect(st("visual_style")).toEqual(["UNCLEAR"]);
    for (const c of ["acceptance_criteria", "content_ownership", "tech_stack"]) expect(st(c)).toEqual(["MISSING"]);
  });
  it("score is low", () => expect(r.readinessScore).toBeLessThan(30));
  it("questions are prioritised", () => {
    const p1 = r.prioritizedQuestions.filter((q) => q.priority === "P1").map((q) => q.relatedRequirementId);
    expect(p1.some((i) => i.startsWith("deliverables"))).toBe(true);
    expect(p1.some((i) => i.startsWith("acceptance"))).toBe(true);
    expect(p1.some((i) => i.startsWith("tech_stack"))).toBe(true);
    expect(r.prioritizedQuestions.some((q) => q.priority === "P2" && q.question.includes("pop"))).toBe(true);
  });
  it("brief keeps TBC and the budget", () => {
    expect(r.editableBriefMarkdown).toContain(TBC);
    expect(r.editableBriefMarkdown).toContain("around 5k");
  });
  it("every non-confirmed brief statement ends with the TBC label", () => {
    for (const q of r.requirements) {
      if (q.status === "CONFIRMED") expect(q.briefStatement).not.toContain(TBC);
      else expect(q.briefStatement.endsWith(TBC)).toBe(true);
    }
  });
});

describe("URL and reference mapping", () => {
  it("URLs become references, not tech stack", () => {
    const r = audit("Look at https://example.com/ref for the style. Budget 2000 USD.");
    expect(r.requirements.find((q) => q.category === "references")?.status).toBe("CONFIRMED");
  });
});

describe("client reply", () => {
  it("keeps original text and offsets, and changes status only with evidence", () => {
    const before = audit(UBER);
    const src = appendClientReply(UBER, "Deliver on 2026-05-01. Acceptance criteria: client signs off the design.");
    expect(src.startsWith(UBER)).toBe(true);
    const after = audit(src);
    expect(after.requirements.find((q) => q.category === "timeline")?.status).toBe("CONFIRMED");
    expect(after.requirements.find((q) => q.category === "acceptance_criteria")?.status).toBe("CONFIRMED");
    const changes = diffAudits(before, after);
    expect(changes.some((c) => c.id === "timeline-0" && c.to === "CONFIRMED")).toBe(true);
    for (const q of after.requirements) {
      if (q.status !== "MISSING") expect(src.slice(q.startIndex, q.endIndex)).toBe(q.verbatimQuote);
    }
  });
  it("rejects an empty reply", () => expect(() => appendClientReply(UBER, "   ")).toThrow());
});

describe("statement of work", () => {
  it("edits never remove the TBC label from unresolved lines", () => {
    const r = audit(UBER);
    const md = renderBriefMarkdown(UBER, r.requirements, { "timeline-0": "Friday 12 June" });
    const line = md.split("\n").find((l) => l.includes("Friday 12 June"))!;
    expect(line).toContain(TBC);
  });
  it("exports keep TBC, Slack output has no markdown bold", () => {
    const r = audit(UBER);
    const input = { source: UBER, requirements: r.requirements, edits: {}, checklist: {}, questions: r.prioritizedQuestions };
    const brief = buildDoc("brief", input);
    expect(brief).toContain(TBC);
    expect(toSlack(brief)).not.toContain("**");
    expect(toPlainText(brief)).toContain("TO BE CONFIRMED");
    expect(toHtml(brief)).toContain("<h1>");
    expect(buildDoc("checklist", input)).toContain(TBC);
  });
  it("question messages include reasons", () => {
    const r = audit(UBER);
    expect(composeMessage(r.prioritizedQuestions, "slack")).toContain("•");
    expect(composeMessage(r.prioritizedQuestions, "email")).toContain("Why:");
  });
});

describe("store: edits, undo/redo, checklist, pending reply", () => {
  beforeEach(() => {
    useBrief.setState({ audit: null, source: "", base: "", replies: [], edits: {}, checklist: {}, past: [], future: [], pending: null });
  });
  it("edit, undo, redo and checklist toggle", () => {
    useBrief.getState().setAudit(UBER, audit(UBER));
    useBrief.getState().edit("timeline-0", "Friday 12 June");
    expect(useBrief.getState().edits["timeline-0"]).toBe("Friday 12 June");
    useBrief.getState().undo();
    expect(useBrief.getState().edits["timeline-0"]).toBeUndefined();
    useBrief.getState().redo();
    expect(useBrief.getState().edits["timeline-0"]).toBe("Friday 12 June");
    useBrief.getState().toggle("budget-0");
    expect(useBrief.getState().checklist["budget-0"]).toBe(false);
  });
  it("applying a reply records it, keeps edits for ids that still exist, and keeps the original locked", () => {
    useBrief.getState().setAudit(UBER, audit(UBER));
    useBrief.getState().edit("visual_style-0", "clean look");
    useBrief.getState().edit("removed-id", "stale");
    const built = buildSource(UBER, ["Deliver on 2026-05-01."]);
    const next = audit(built.source);
    useBrief.getState().setPending({
      replyText: "Deliver on 2026-05-01.", source: built.source, segments: built.segments, audit: next,
      changes: [], conflicts: [], scoreBefore: 20, scoreAfter: next.readinessScore,
    });
    useBrief.getState().applyPending();
    expect(useBrief.getState().replies).toEqual(["Deliver on 2026-05-01."]);
    expect(useBrief.getState().base).toBe(UBER);
    expect(useBrief.getState().audit?.originalRequest).toBe(built.source);
    expect(useBrief.getState().edits["visual_style-0"]).toBe("clean look");
    expect(useBrief.getState().edits["removed-id"]).toBeUndefined();
  });
});

describe("client reply segments and conflicts", () => {
  it("source keeps the original as segment 0 and labels each reply", () => {
    const b = buildSource(UBER, ["Deliver on 2026-05-01.", "Budget is $200."]);
    expect(b.segments[0]).toMatchObject({ kind: "original", start: 0, end: UBER.length });
    expect(b.segments[1].kind).toBe("reply");
    expect(b.source.slice(b.segments[2].start, b.segments[2].end)).toBe("Budget is $200.");
  });
  it("a reply with a different budget is flagged as a conflict, not silently replaced", () => {
    const base = "Fix the login bug on our website. Budget $150.";
    const b = buildSource(base, ["Budget is $200."]);
    const next = audit(b.source);
    const conflicts = detectConflicts(next, b.segments);
    expect(conflicts.length).toBe(1);
    expect(conflicts[0].category).toBe("budget");
    expect(conflicts[0].current).toBe("$150");
    expect(conflicts[0].proposed).toBe("$200");
    expect(next.requirements.find((r) => r.category === "budget")?.verbatimQuote).toBe("$150");
  });
  it("the user's example: features and a January date from a reply update the audit", () => {
    const base = "Can you fix the login bug on our website? Budget $150.";
    const b = buildSource(base, ["We need login, password reset and user registration. Deadline January 15."]);
    const before = audit(base);
    const after = audit(b.source);
    expect(after.requirements.find((r) => r.category === "deliverables")?.status).toBe("CONFIRMED");
    expect(after.requirements.find((r) => r.category === "timeline")?.status).toBe("CONFIRMED");
    expect(diffAudits(before, after).map((c) => c.id)).toEqual(expect.arrayContaining(["deliverables-0", "timeline-0"]));
  });
});

describe("edge cases", () => {
  it("empty message: nothing confirmed, score 0, no crash", () => {
    const r = audit("");
    expect(r.requirements.every((q) => q.status === "MISSING")).toBe(true);
    expect(r.readinessScore).toBe(0);
  });
  it("ambiguous requirement stays UNCLEAR and never becomes CONFIRMED on its own", () => {
    const r = audit("Make it modern, clean and fast.");
    expect(r.requirements.filter((q) => q.category === "visual_style").every((q) => q.status === "UNCLEAR")).toBe(true);
  });
  it("explanation carries the segment label for evidence from a reply", () => {
    const b = buildSource("Can you fix the login bug? Budget $150.", ["Deadline January 15."]);
    const ex = explainScore(audit(b.source).requirements, b.segments);
    const timeline = ex.rows.find((r) => r.dimension === "timeline")!;
    expect(timeline.evidence.some((e) => e.source === "Client reply 1")).toBe(true);
  });
});

describe("privacy", () => {
  it("recommends offline for NDA messages in hosted mode only", () => {
    expect(ndaWarning(true, "hosted")).not.toBeNull();
    expect(ndaWarning(true, "offline")).toBeNull();
    expect(ndaWarning(false, "hosted")).toBeNull();
  });
});

describe("AI output", () => {
  it("rejects invalid status", () => {
    expect(() => parseAiRequirements(JSON.stringify({ requirements: [{ id: "1", status: "SURE" }] }))).toThrow();
  });
  it("AI CONFIRMED with a fake quote is downgraded by audit()", () => {
    const r = audit(UBER, [{ id: "budget-0", status: "CONFIRMED", category: "budget", verbatimQuote: "React app", startIndex: 0, endIndex: 9, ambiguityReason: "", briefStatement: "Budget" }]);
    expect(r.requirements[0].status).toBe("MISSING");
    expect(r.requirements[0].needsReview).toBe(true);
  });
});

describe("scoring", () => {
  const full = "Build a website and landing page. Acceptance criteria: passes review by client. We will provide all copy. Use WordPress. Deliver on 2026-05-01.";
  it("full spec scores high with no blockers", () => {
    expect(audit(full).readinessScore).toBeGreaterThanOrEqual(85);
  });
  it("blocking cap applies even when other dimensions are strong", () => {
    const reqs = audit(full).requirements.map((q) => q.category === "acceptance_criteria" ? { ...q, status: "MISSING" as const } : q);
    const s = computeReadiness(reqs);
    expect(s.uncapped).toBeGreaterThan(40);
    expect(s.score).toBe(40);
    expect(s.capped).toBe(true);
  });
});

import { accuracy } from "@/lib/eval/accuracy";
import { explainScore } from "@/lib/scoring/explain";
import { reauditWithReplies } from "@/lib/reply";
import { runHeuristic } from "@/lib/heuristic";

describe("accuracy function", () => {
  it("counts per category and uses the first match, like the Studio", () => {
    const fake = (_: string) => [
      { category: "budget" as const, status: "CONFIRMED" as const },
      { category: "budget" as const, status: "MISSING" as const },
    ];
    const r = accuracy([{ message: "x", expected: { budget: "CONFIRMED", timeline: "UNCLEAR" } }], fake);
    expect(r.total).toBe(2);
    expect(r.correct).toBe(1);
    expect(r.percent).toBe(50);
    expect(r.failures[0]).toContain("timeline");
  });
});

describe("reauditWithReplies", () => {
  it("a reply line can supply evidence and is tagged with its line id", () => {
    const { requirements } = reauditWithReplies(
      [{ id: "original", text: UBER }, { id: "reply-1", text: "Deliver on 2026-05-01." }],
      runHeuristic,
    );
    const timeline = requirements.find((r) => r.category === "timeline")!;
    expect(timeline.status).toBe("CONFIRMED");
    expect(timeline.evidenceLineId).toBe("reply-1");
  });
  it("a fake quote is downgraded, and UNCLEAR without a quote is downgraded too", () => {
    const fake = () => [
      { id: "a", status: "CONFIRMED" as const, category: "budget" as const, verbatimQuote: "not in text", startIndex: 0, endIndex: 5, ambiguityReason: "", briefStatement: "x" },
      { id: "b", status: "UNCLEAR" as const, category: "timeline" as const, verbatimQuote: "", startIndex: 0, endIndex: 0, ambiguityReason: "", briefStatement: "y" },
    ];
    const { requirements } = reauditWithReplies([{ id: "original", text: UBER }], fake);
    expect(requirements.every((r) => r.status === "MISSING")).toBe(true);
  });
});

describe("explainScore", () => {
  it("matches the readiness score and gives a reason and question per dimension", () => {
    const r = audit(UBER);
    const ex = explainScore(r.requirements);
    expect(ex.score).toBe(r.readinessScore);
    expect(ex.rows).toHaveLength(5);
    const deliverables = ex.rows.find((x) => x.dimension === "deliverables")!;
    expect(deliverables.status).toBe("UNCLEAR");
    expect(deliverables.question.length).toBeGreaterThan(0);
    expect(ex.rows.find((x) => x.dimension === "content_ownership")!.reason).toContain("nothing about");
  });
  it("explains a blocking cap in words", () => {
    const reqs = audit("Build a website and landing page. We will provide all copy. Use WordPress. Deliver on 2026-05-01.").requirements;
    const ex = explainScore(reqs);
    expect(ex.capped).toBe(true);
    expect(ex.capNote).toContain("Acceptance criteria is missing");
    expect(ex.capNote).toContain("(cap 40)");
  });
});
