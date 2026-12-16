"use client";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import type { Pending } from "@/store/brief-store";

export function ReplyPanel({ busy, pending, replies, onCheck, onApply, onDiscard }: {
  busy: boolean; pending: Pending | null; replies: string[];
  onCheck: (text: string) => void; onApply: () => void; onDiscard: () => void;
}) {
  const [text, setText] = useState("");
  return (
    <div className="space-y-4">
      <textarea aria-label="Client reply" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Paste the client's answer. It is added as a new reply, and the original message stays unchanged."
        className="h-24 w-full rounded-xl border border-slate-300 p-3 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
      <Button disabled={!text.trim() || busy} onClick={() => onCheck(text)}>
        {busy ? "Re-analyzing…" : "Check reply and re-analyze"}
      </Button>

      {pending && (
        <div className="space-y-3 rounded-xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-violet-50 p-4 text-sm">
          <div className="font-semibold text-indigo-900">Updated after reply {replies.length + 1}</div>
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-lg bg-white px-3 py-1 font-medium">Readiness {pending.scoreBefore} → {pending.scoreAfter}</span>
            <span className="text-slate-600">The statement of work will be regenerated when you apply.</span>
          </div>

          {pending.conflicts.map((c) => (
            <p key={c.replyIndex + c.category} className="rounded-lg bg-amber-100 p-2.5 text-amber-900">⚠ {c.message}</p>
          ))}

          {pending.changes.length === 0 ? (
            <p>No status changes. The reply did not add verbatim evidence for any open item.</p>
          ) : (
            <ul className="space-y-2">
              {pending.changes.map((c) => (
                <li key={c.id} className="flex flex-wrap items-center gap-2">
                  <Badge tone={c.from === "NEW" ? "neutral" : c.from}>{c.from}</Badge>
                  <span>→</span>
                  <Badge tone={c.to}>{c.to}</Badge>
                  <span>{c.label}</span>
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            <Button onClick={() => { onApply(); setText(""); }}>Apply changes</Button>
            <Button variant="ghost" onClick={onDiscard}>Discard</Button>
          </div>
        </div>
      )}

      {replies.length > 0 && (
        <div>
          <div className="mb-2 text-sm font-semibold">Applied replies</div>
          <ol className="space-y-2 text-sm">
            {replies.map((r, i) => (
              <li key={i} className="rounded-xl border-l-4 border-violet-500 bg-violet-50 p-3">
                <span className="mr-2 font-semibold text-violet-700">Reply {i + 1}</span>{r}
              </li>
            ))}
          </ol>
        </div>
      )}
    </div>
  );
}
