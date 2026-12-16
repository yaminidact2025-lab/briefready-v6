import { audit } from "@/lib/brief";
import type { BriefAuditResult } from "@/lib/schema";
import { AiResponseSchema } from "@/lib/ai";
import type { PrivacyMode, Provider } from "@/lib/privacy";

/** Offline runs in-browser. Hosted sends the source to /api/audit; the AI output is re-verified by audit(). */
export async function runAudit(source: string, mode: PrivacyMode, provider: Provider): Promise<BriefAuditResult> {
  if (mode === "offline") return audit(source);
  const res = await fetch("/api/audit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ source, provider }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(body.error ?? "The AI request failed.");
  return audit(source, AiResponseSchema.parse(body).requirements);
}
