"use client";
import { useState } from "react";
import type { Explanation } from "@/lib/scoring/explain";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const barColor = (status: string) =>
  status === "CONFIRMED" ? "from-green-500 to-emerald-500" : status === "UNCLEAR" ? "from-amber-400 to-orange-500" : "from-rose-500 to-red-500";

export function ScoreExplain({ ex }: { ex: Explanation }) {
  const [copied, setCopied] = useState<string | null>(null);
  const copy = async (key: string, text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(key);
    setTimeout(() => setCopied(null), 1500);
  };
  return (
    <div className="space-y-3 text-sm">
      {ex.capNote && <p className="rounded-xl bg-rose-50 p-3 text-rose-800">{ex.capNote}</p>}
      {ex.rows.map((r) => (
        <div key={r.dimension} className="rounded-xl border border-slate-200 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-semibold">{r.label}</span>
            <span className="flex items-center gap-2"><Badge tone={r.status}>{r.status}</Badge><span className="font-medium text-slate-600">{r.score}/100</span></span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
            <div className={`h-2 rounded-full bg-gradient-to-r ${barColor(r.status)}`} style={{ width: `${r.score}%` }} />
          </div>
          <p className="mt-2 text-slate-700">{r.reason}</p>

          {r.evidence.length > 0 && (
            <ul className="mt-2 space-y-1 text-xs text-slate-600">
              {r.evidence.map((e) => (
                <li key={e.id}>
                  <span className="font-medium">{e.source}:</span> {e.quote ? `"${e.quote}"` : "no quote"} <span className="text-slate-400">({e.reason})</span>
                </li>
              ))}
            </ul>
          )}

          {r.question && (
            <div className="mt-3 flex flex-wrap items-center gap-2 rounded-lg bg-violet-50 p-2.5">
              <span className="text-xs text-violet-900">Ask the client: {r.question}</span>
              <Button size="sm" variant="outline" onClick={() => copy(r.dimension, r.question)}>
                {copied === r.dimension ? "Copied" : "Copy question"}
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
