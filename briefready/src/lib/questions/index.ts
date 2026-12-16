import type { ExtractedRequirement, PrioritizedQuestion } from "@/lib/schema";

const T: Record<string, { p: "P1" | "P2" | "P3"; q: (r: ExtractedRequirement) => string; why: string }> = {
  deliverables: { p: "P1", q: (r) => r.verbatimQuote ? `Which specific features and screens are included in "${r.verbatimQuote}"?` : "Which features and deliverables are included in this project?", why: "Blocks architecture and pricing." },
  acceptance_criteria: { p: "P1", q: () => "How will we both know the project is complete? What must be true for you to sign off?", why: "Without a definition of done, scope can't be priced or closed." },
  tech_stack: { p: "P1", q: () => "Which platform(s) must it support (web, iOS, Android), and do you have hosting or stack requirements?", why: "Blocks architecture and cost." },
  budget: { p: "P1", q: () => "What is your budget for this project?", why: "Blocks pricing." },
  timeline: { p: "P2", q: (r) => r.verbatimQuote ? `What calendar date does "${r.verbatimQuote}" mean, and what must be delivered by then?` : "What is your target delivery date?", why: "The deadline is not a concrete date." },
  content_ownership: { p: "P2", q: () => "Who will provide the copy, images, logo and other assets?", why: "Blocks design and content work." },
  visual_style: { p: "P2", q: (r) => r.verbatimQuote ? `What does "${r.verbatimQuote}" look like to you? Can you share 2–3 reference examples?` : "What visual style do you have in mind? Can you share 2–3 reference examples?", why: "Subjective wording can't be tested." },
};

export function composeQuestions(reqs: ExtractedRequirement[]): PrioritizedQuestion[] {
  const order = { P1: 0, P2: 1, P3: 2 };
  return reqs.filter((r) => r.status !== "CONFIRMED").map((r) => {
    const t = T[r.category] ?? { p: "P3" as const, q: () => `Can you clarify: ${r.briefStatement}?`, why: r.ambiguityReason };
    return { id: `q-${r.id}`, priority: t.p, question: t.q(r), reason: r.ambiguityReason || t.why, relatedRequirementId: r.id };
  }).sort((a, b) => order[a.priority] - order[b.priority]);
}

export function composeMessage(qs: PrioritizedQuestion[], style: "email" | "slack", name?: string): string {
  if (!qs.length) return "No questions selected.";
  if (style === "slack") {
    const greet = name ? `Hey ${name}!` : "Hey!";
    return `${greet} Before I put the quote together, could you help with a few things?\n\n${qs.map((q) => `• ${q.question}\n   _${q.reason}_`).join("\n")}\n\nThanks!`;
  }
  return `Hi${name ? ` ${name}` : " there"},\n\nThank you for your message. To prepare an accurate scope and quote, could you please clarify the following?\n\n${qs.map((q, i) => `${i + 1}. ${q.question}\n   Why: ${q.reason}`).join("\n")}\n\nOnce I have your answers I'll send over a written brief for approval.\n\nKind regards`;
}
