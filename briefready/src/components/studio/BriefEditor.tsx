"use client";
import type { ExtractedRequirement } from "@/lib/schema";
import { TBC } from "@/lib/schema";
import { SECTIONS } from "@/lib/brief";
import { stripTBC } from "@/lib/tbc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface Props {
  requirements: ExtractedRequirement[];
  edits: Record<string, string>;
  done: Record<string, boolean>;
  canUndo: boolean;
  canRedo: boolean;
  onEdit: (id: string, text: string) => void;
  onToggle: (id: string) => void;
  onUndo: () => void;
  onRedo: () => void;
}

export function BriefEditor({ requirements, edits, done, canUndo, canRedo, onEdit, onToggle, onUndo, onRedo }: Props) {
  const sections = SECTIONS
    .map((s) => ({ title: s.title, items: requirements.filter((r) => s.cats.includes(r.category) && !(r.category === "budget" && r.status === "MISSING")) }))
    .filter((s) => s.items.length > 0);
  const checklist = requirements.filter((r) => r.category !== "references");

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={!canUndo} onClick={onUndo}>Undo</Button>
        <Button size="sm" variant="outline" disabled={!canRedo} onClick={onRedo}>Redo</Button>
      </div>

      {sections.map((s) => (
        <div key={s.title}>
          <h3 className="mb-2 text-sm font-semibold">{s.title}</h3>
          <div className="space-y-2">
            {s.items.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-2">
                <Badge tone={r.status}>{r.status}</Badge>
                <input aria-label={`Edit ${r.category.replace(/_/g, " ")}`}
                  value={edits[r.id] ?? stripTBC(r.briefStatement)}
                  onChange={(e) => onEdit(r.id, e.target.value)}
                  className="min-w-0 flex-1 rounded-md border border-slate-300 px-2 py-1 text-sm" />
                {r.status !== "CONFIRMED" && <span className="text-xs font-medium text-amber-900">{TBC}</span>}
              </div>
            ))}
          </div>
        </div>
      ))}

      <div>
        <h3 className="mb-2 text-sm font-semibold">Deliverables checklist</h3>
        <ul className="space-y-1.5">
          {checklist.map((r) => (
            <li key={r.id}>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={!!done[r.id]} onChange={() => onToggle(r.id)} />
                <span>{stripTBC(r.briefStatement)}</span>
                {r.status !== "CONFIRMED" && <span className="text-xs text-amber-900">[TBC]</span>}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
