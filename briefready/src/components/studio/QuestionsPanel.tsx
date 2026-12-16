"use client";
import type { PrioritizedQuestion } from "@/lib/schema";
import { Button } from "@/components/ui/button";

export function QuestionsPanel({ questions, off, onToggle, style, onStyle, message, onCopy }: {
  questions: PrioritizedQuestion[]; off: Set<string>; onToggle: (id: string) => void;
  style: "email" | "slack"; onStyle: (s: "email" | "slack") => void; message: string; onCopy: () => void;
}) {
  return (
    <div className="space-y-3">
      <ul className="space-y-2 text-sm">
        {questions.map((q) => (
          <li key={q.id}>
            <label className="flex gap-2">
              <input type="checkbox" className="mt-1" checked={!off.has(q.id)} onChange={() => onToggle(q.id)} />
              <span>
                <span className="font-semibold">{q.priority}</span> {q.question}
                <span className="block text-xs text-slate-500">{q.reason}</span>
              </span>
            </label>
          </li>
        ))}
      </ul>
      <div className="flex items-center gap-2 text-sm">
        <select aria-label="Message style" value={style} onChange={(e) => onStyle(e.target.value as "email" | "slack")} className="rounded-md border border-slate-300 px-2 py-1">
          <option value="email">Email</option>
          <option value="slack">Slack</option>
        </select>
        <Button size="sm" variant="outline" onClick={onCopy}>Copy message</Button>
      </div>
      <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-3 text-xs">{message}</pre>
    </div>
  );
}
