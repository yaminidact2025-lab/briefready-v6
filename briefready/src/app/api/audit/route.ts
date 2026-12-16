import { NextResponse } from "next/server";
import { generateObject } from "ai";
import { google } from "@ai-sdk/google";
import { openai } from "@ai-sdk/openai";
import { AiResponseSchema, SYSTEM_PROMPT } from "@/lib/ai";

// Hosted mode only. Keys stay in .env.local and are read on the server.
export async function POST(req: Request) {
  const body = await req.json().catch(() => null);
  const source = body?.source;
  const provider = body?.provider === "openai" ? "openai" : "google";
  if (typeof source !== "string" || !source.trim()) {
    return NextResponse.json({ error: "The message is empty." }, { status: 400 });
  }
  const keyName = provider === "openai" ? "OPENAI_API_KEY" : "GOOGLE_GENERATIVE_AI_API_KEY";
  if (!process.env[keyName]) {
    return NextResponse.json({ error: `${keyName} is not set in .env.local.` }, { status: 501 });
  }
  const model = provider === "openai"
    ? openai(process.env.OPENAI_MODEL ?? "gpt-4o-mini")
    : google(process.env.GEMINI_MODEL ?? "gemini-2.5-flash");
  try {
    // Structured output validated against the Zod schema by the AI SDK.
    const { object } = await generateObject({ model, schema: AiResponseSchema, system: SYSTEM_PROMPT, prompt: source });
    return NextResponse.json(object);
  } catch (e) {
    return NextResponse.json({ error: "The AI response did not match the schema or the request failed.", detail: String(e) }, { status: 502 });
  }
}
