import { z } from "zod";
import { AiRequirementSchema, type ExtractedRequirement } from "@/lib/schema";

export const AiResponseSchema = z.object({ requirements: z.array(AiRequirementSchema) });

export const SYSTEM_PROMPT = `You extract project requirements from a client message.
Rules:
- Never invent requirements. Report only what the message says or clearly leaves out.
- verbatimQuote must be copied exactly from the message, with startIndex and endIndex as 0-based offsets (end exclusive). Use an empty quote for MISSING items.
- CONFIRMED: the client states the fact explicitly. UNCLEAR: mentioned but vague or incomplete (for example "by Friday" or "make it pop"). MISSING: not mentioned at all.
- Never upgrade an uncertain statement to CONFIRMED.
- Categories: deliverables, content_ownership, timeline, acceptance_criteria, tech_stack, budget, visual_style, references.
- briefStatement is one short sentence describing the item.
Return only the JSON object.`;

export function parseAiRequirements(text: string): ExtractedRequirement[] {
  const json = text.replace(/^```(?:json)?\s*|\s*```$/g, "").trim();
  return AiResponseSchema.parse(JSON.parse(json)).requirements;
}
