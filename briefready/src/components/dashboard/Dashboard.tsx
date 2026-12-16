"use client";
import type { BriefAuditResult } from "@/lib/schema";
import type { Explanation } from "@/lib/scoring/explain";
import type { HistoryPoint } from "@/lib/scoring/history";
import type { Segment } from "@/lib/reply";
import { arcDash, axisEnd, radarPoints, ringPoints, sparkline, yFor } from "./charts";

const DIMS = [
  { key: "deliverables", label: "Deliverables" },
  { key: "timeline", label: "Timeline" },
  { key: "acceptance_criteria", label: "Acceptance criteria" },
  { key: "content_ownership", label: "Content ownership" },
  { key: "tech_stack", label: "Tech stack and hosting" },
];

const CHIP: Record<string, string> = {
  CONFIRMED: "bg-emerald-400/15 text-emerald-300 ring-emerald-400/30",
  UNCLEAR: "bg-amber-400/15 text-amber-300 ring-amber-400/30",
  MISSING: "bg-rose-400/15 text-rose-300 ring-rose-400/30",
};
const DOT = ["bg-fuchsia-400", "bg-cyan-400", "bg-amber-400", "bg-emerald-400"];
const PANEL = "rounded-2xl bg-gradient-to-b from-[#3b1d78] to-[#1d1248] p-5 ring-1 ring-white/10";
const CARD = "rounded-2xl bg-gradient-to-b from-[#2d1a6b] to-[#170f3d] p-4 ring-1 ring-white/10";

export function Dashboard({ audit, explanation, history, segments }: {
  audit: BriefAuditResult;
  explanation: Explanation;
  history: HistoryPoint[];
  segments: Segment[];
}) {
  const last = history.at(-1) ?? { label: "Original message", score: audit.readinessScore, dims: {} as Record<string, number> };
  const prev = history.length > 1 ? history[history.length - 2] : undefined;
  const delta = prev ? last.score - prev.score : 0;
  const radarRows = explanation.rows;

  return (
    <div className="rounded-3xl bg-[#140d2e] p-4 text-white shadow-2xl ring-1 ring-white/10 md:p-6">
      {/* shared gradients */}
      <svg width="0" height="0" className="absolute" aria-hidden="true">
        <defs>
          <linearGradient id="dash-arc" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0%" stopColor="#f0abfc" />
            <stop offset="100%" stopColor="#3b82f6" />
          </linearGradient>
          <linearGradient id="dash-area" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#e879f9" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#e879f9" stopOpacity="0" />
          </linearGradient>
        </defs>
      </svg>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Overall readiness */}
        <div className={PANEL}>
          <div className="font-semibold">Overall readiness</div>
          <div className="text-xs text-white/50">Last update: {new Date().toLocaleDateString()}</div>
          <div className="relative mx-auto mt-4 w-full max-w-xs">
            <svg viewBox="0 0 200 118" className="w-full" role="img" aria-label={`Readiness ${last.score} of 100`}>
              <path d="M10 100 A90 90 0 0 1 190 100" fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="14" strokeLinecap="round" />
              <path d="M10 100 A90 90 0 0 1 190 100" fill="none" stroke="url(#dash-arc)" strokeWidth="14" strokeLinecap="round" strokeDasharray={arcDash(last.score)} />
            </svg>
            <div className="absolute inset-x-0 bottom-0 text-center">
              <div className="text-4xl font-bold">{last.score}<span className="text-lg text-white/50">/100</span></div>
              <div className={`text-sm ${delta >= 0 ? "text-emerald-300" : "text-rose-300"}`}>
                {delta >= 0 ? "↑" : "↓"} {Math.abs(delta)} pts since {prev ? prev.label.toLowerCase() : "the first analysis"}
              </div>
            </div>
          </div>
        </div>

        {/* Category scores */}
        <div className={PANEL}>
          <div className="font-semibold">Category scores</div>
          <div className="mt-3 grid items-center gap-4 sm:grid-cols-2">
            <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-[220px]" role="img" aria-label="Category radar">
              {[25, 50, 75, 100].map((l) => (
                <polygon key={l} points={ringPoints(l, radarRows.length)} fill="none" stroke="rgba(255,255,255,0.12)" />
              ))}
              {radarRows.map((_, i) => {
                const e = axisEnd(i, radarRows.length);
                return <line key={i} x1="100" y1="100" x2={e.x} y2={e.y} stroke="rgba(255,255,255,0.12)" />;
              })}
              <polygon points={radarPoints(radarRows.map((r) => r.score))} fill="rgba(168,85,247,0.45)" stroke="#d8b4fe" strokeWidth="2" />
            </svg>
            <ul className="space-y-2 text-sm">
              {radarRows.map((r) => (
                <li key={r.dimension} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
                  <span className="text-white/80">{r.label}</span>
                  <span className="font-semibold">{r.score}%</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Dimension cards with history sparklines */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {DIMS.map((d) => {
          const row = explanation.rows.find((r) => r.dimension === d.key);
          const values = history.map((h) => h.dims[d.key] ?? 0);
          const sp = sparkline(values, 260, 100, 8);
          const sources = [...new Set((row?.evidence ?? []).filter((e) => e.status !== "MISSING" && e.source !== "No evidence").map((e) => e.source))];
          return (
            <div key={d.key} className={CARD}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-medium">{d.label}</span>
                {row && <span className={`rounded-full px-2 py-0.5 text-xs ring-1 ${CHIP[row.status]}`}>{row.status.toLowerCase()}</span>}
              </div>
              <svg viewBox="0 0 260 100" className="mt-3 w-full" role="img" aria-label={`${d.label} history`}>
                {[0, 50, 100].map((l) => (
                  <g key={l}>
                    <line x1="28" x2="258" y1={yFor(l, 100, 8)} y2={yFor(l, 100, 8)} stroke="rgba(255,255,255,0.1)" />
                    <text x="0" y={yFor(l, 100, 8) + 3} fontSize="8" fill="rgba(255,255,255,0.45)">{l}%</text>
                  </g>
                ))}
                {sp.area && <path d={sp.area} fill="url(#dash-area)" />}
                {sp.line && <path d={sp.line} fill="none" stroke="#e879f9" strokeWidth="2" />}
                {sp.points.map((p, i) => <circle key={i} cx={p.x} cy={p.y} r="3" fill="#f5d0fe" />)}
              </svg>
              <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-white/60">
                <span>Data sources:</span>
                {sources.length === 0 && <span className="text-white/40">none yet</span>}
                {sources.map((s, i) => (
                  <span key={s} className="flex items-center gap-1"><span className={`h-2 w-2 rounded-full ${DOT[i % DOT.length]}`} />{s}</span>
                ))}
              </div>
            </div>
          );
        })}

        {/* Evidence sources */}
        <div className={CARD}>
          <div className="text-sm font-medium">Evidence sources</div>
          <p className="mt-1 text-xs text-white/50">Verified quotes per message segment.</p>
          <ul className="mt-3 space-y-2 text-sm">
            {segments.map((seg) => {
              const n = audit.requirements.filter((r) => r.status !== "MISSING" && r.startIndex >= seg.start && r.startIndex < seg.end).length;
              const label = seg.kind === "original" ? "Original message" : `Client reply ${seg.index}`;
              return (
                <li key={label} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2">
                  <span className="flex items-center gap-2"><span className={`h-2 w-2 rounded-full ${DOT[seg.index % DOT.length]}`} />{label}</span>
                  <span className="text-white/70">{n} quote{n === 1 ? "" : "s"}</span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
}
