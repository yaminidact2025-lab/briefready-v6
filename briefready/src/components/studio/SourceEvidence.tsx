"use client";
import { useEffect, useMemo } from "react";
import type { ExtractedRequirement } from "@/lib/schema";
import type { Segment } from "@/lib/reply";
import { stripTBC } from "@/lib/tbc";
import { Badge } from "@/components/ui/badge";

interface Span { start: number; end: number; reqs: ExtractedRequirement[] }
export type Piece = { text: string; span?: Span; index?: number };

/** Highlight pieces for one range of the source. Overlapping quotes are skipped, but stay in the list. */
export function buildPieces(source: string, reqs: ExtractedRequirement[], from = 0, to = source.length, firstIndex = 0) {
  const groups = new Map<string, Span>();
  for (const r of reqs) {
    if (r.status === "MISSING" || r.endIndex <= r.startIndex) continue;
    if (r.startIndex < from || r.endIndex > to) continue;
    const key = `${r.startIndex}:${r.endIndex}`;
    const g = groups.get(key) ?? { start: r.startIndex, end: r.endIndex, reqs: [] };
    g.reqs.push(r);
    groups.set(key, g);
  }
  const spans = [...groups.values()].sort((a, b) => a.start - b.start);
  const out: Piece[] = [];
  let pos = from;
  let idx = firstIndex;
  for (const s of spans) {
    if (s.start < pos) continue;
    if (s.start > pos) out.push({ text: source.slice(pos, s.start) });
    out.push({ text: source.slice(s.start, s.end), span: s, index: idx++ });
    pos = s.end;
  }
  if (pos < to) out.push({ text: source.slice(pos, to) });
  return { pieces: out, nextIndex: idx };
}

export function SourceEvidence({ source, segments, reqs, selectedId, onSelect }: {
  source: string; segments: Segment[]; reqs: ExtractedRequirement[]; selectedId: string | null; onSelect: (id: string) => void;
}) {
  const built = useMemo(() => {
    let idx = 0;
    return segments.map((seg) => {
      const r = buildPieces(source, reqs, seg.start, seg.end, idx);
      idx = r.nextIndex;
      return { seg, pieces: r.pieces };
    });
  }, [source, segments, reqs]);

  const selectedIndex = built.flatMap((b) => b.pieces).find((p) => p.span?.reqs.some((r) => r.id === selectedId))?.index;
  const selectedSpan = built.flatMap((b) => b.pieces).find((p) => p.index !== undefined && p.index === selectedIndex)?.span;

  // Requirement selected in the list → scroll to its quote in the source.
  useEffect(() => {
    if (selectedIndex !== undefined) document.getElementById(`span-${selectedIndex}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }, [selectedIndex]);

  return (
    <div className="space-y-3">
      {built.map(({ seg, pieces }) => (
        <div key={seg.kind + seg.index}
          className={seg.kind === "reply" ? "rounded-xl border-l-4 border-violet-500 bg-violet-50 p-3" : "rounded-xl border border-slate-200 bg-slate-50 p-3"}>
          <div className={`mb-1.5 text-xs font-semibold ${seg.kind === "reply" ? "text-violet-700" : "text-slate-600"}`}>
            {seg.kind === "reply" ? `Client reply ${seg.index}` : "Original message"}
          </div>
          <p className="whitespace-pre-wrap text-sm leading-relaxed">
            {pieces.map((p, i) => p.span ? (
              <mark key={i} id={`span-${p.index}`} onClick={() => onSelect(p.span!.reqs[0].id)}
                className={`cursor-pointer rounded px-0.5 ${p.span.reqs.some((r) => r.status === "UNCLEAR") ? "bg-amber-200" : "bg-green-200"} ${p.index === selectedIndex ? "outline outline-2 outline-indigo-600" : ""}`}>
                {p.text}
              </mark>
            ) : <span key={i}>{p.text}</span>)}
          </p>
        </div>
      ))}
      {selectedSpan && (
        <div className="space-y-1.5 rounded-xl bg-indigo-50 p-3 text-sm">
          <div className="text-xs text-slate-500">This phrase supports:</div>
          {selectedSpan.reqs.map((r) => (
            <div key={r.id} className="flex items-start gap-2">
              <Badge tone={r.status}>{r.status}</Badge>
              <span>{stripTBC(r.briefStatement)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
