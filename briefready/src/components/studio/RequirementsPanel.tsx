"use client";
import type { ExtractedRequirement } from "@/lib/schema";
import { stripTBC } from "@/lib/tbc";
import { Badge } from "@/components/ui/badge";

export function RequirementsPanel({ reqs, selectedId, onSelect }: {
  reqs: ExtractedRequirement[]; selectedId: string | null; onSelect: (id: string) => void;
}) {
  return (
    <ul className="space-y-1.5 text-sm">
      {reqs.map((r) => (
        <li key={r.id}>
          <button onClick={() => onSelect(r.id)}
            className={`w-full rounded-lg border p-2.5 text-left ${selectedId === r.id ? "border-slate-900 bg-slate-50" : "border-transparent hover:bg-slate-50"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={r.status}>{r.status}</Badge>
              <span className="text-xs text-slate-500">{r.category.replace(/_/g, " ")}</span>
            </div>
            <div className="mt-1">
              {stripTBC(r.briefStatement)}
              {r.status !== "CONFIRMED" && <span className="ml-1 text-xs text-slate-500">[TBC]</span>}
            </div>
            {r.ambiguityReason && <div className="text-xs text-slate-500">{r.ambiguityReason}</div>}
            {r.needsReview && <div className="text-xs text-red-700">Needs human review</div>}
          </button>
        </li>
      ))}
    </ul>
  );
}
