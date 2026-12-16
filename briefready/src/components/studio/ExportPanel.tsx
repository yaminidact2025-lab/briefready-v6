"use client";
import type { DocKind } from "@/lib/export";
import { Button } from "@/components/ui/button";

export function ExportPanel({ doc, onDoc, onMarkdown, onRich, onSlack, onPlain, onPdf }: {
  doc: DocKind; onDoc: (d: DocKind) => void; onMarkdown: () => void; onRich: () => void;
  onSlack: () => void; onPlain: () => void; onPdf: () => void;
}) {
  return (
    <div className="space-y-3 text-sm">
      <select aria-label="Export document" value={doc} onChange={(e) => onDoc(e.target.value as DocKind)} className="rounded-md border border-slate-300 px-2 py-1">
        <option value="brief">Project brief</option>
        <option value="questions">Prioritized questions</option>
        <option value="checklist">Deliverables checklist</option>
        <option value="readiness">Readiness report</option>
      </select>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" onClick={onMarkdown}>Markdown (Notion, Linear)</Button>
        <Button size="sm" variant="outline" onClick={onRich}>Rich text (Gmail, Docs)</Button>
        <Button size="sm" variant="outline" onClick={onSlack}>Slack</Button>
        <Button size="sm" variant="outline" onClick={onPlain}>Plain text</Button>
        <Button size="sm" variant="outline" onClick={onPdf}>PDF</Button>
      </div>
    </div>
  );
}
