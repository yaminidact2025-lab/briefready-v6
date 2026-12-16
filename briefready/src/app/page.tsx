"use client";
import { useMemo, useState } from "react";
import { useBrief } from "@/store/brief-store";
import { computeReadiness } from "@/lib/scoring";
import { buildDoc, toHtml, toPlainText, toSlack, toPdf, type DocKind } from "@/lib/export";
import { composeMessage } from "@/lib/questions";
import { PRIVACY_COPY, PROVIDER_LABEL, ndaWarning, hostedConsent, type Provider } from "@/lib/privacy";
import { runAudit } from "@/lib/run";
import { buildSource, detectConflicts, diffAudits } from "@/lib/reply";
import { explainScore } from "@/lib/scoring/explain";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Dashboard } from "@/components/dashboard/Dashboard";
import { Rail } from "@/components/dashboard/Rail";
import { SourceEvidence } from "@/components/studio/SourceEvidence";
import { RequirementsPanel } from "@/components/studio/RequirementsPanel";
import { ReplyPanel } from "@/components/studio/ReplyPanel";
import { BriefEditor } from "@/components/studio/BriefEditor";
import { QuestionsPanel } from "@/components/studio/QuestionsPanel";
import { ExportPanel } from "@/components/studio/ExportPanel";
import { ScoreExplain } from "@/components/studio/ScoreExplain";

const errMsg = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const section = "text-lg font-semibold text-slate-900";
const barColor = (score: number) => (score >= 75 ? "from-green-500 to-emerald-500" : score >= 40 ? "from-amber-400 to-orange-500" : "from-rose-500 to-red-500");

export default function Studio() {
  const s = useBrief();
  const { audit } = s;
  const [style, setStyle] = useState<"email" | "slack">("email");
  const [off, setOff] = useState<Set<string>>(new Set());
  const [doc, setDoc] = useState<DocKind>("brief");

  const reqs = useMemo(() => audit?.requirements ?? [], [audit]);
  const segments = useMemo(() => buildSource(s.base, s.replies).segments, [s.base, s.replies]);
  const score = useMemo(() => (audit ? computeReadiness(reqs) : null), [audit, reqs]);
  const explanation = useMemo(() => (audit ? explainScore(reqs, segments) : null), [audit, reqs, segments]);
  const done = useMemo(
    () => Object.fromEntries(reqs.map((r) => [r.id, s.checklist[r.id] ?? r.status === "CONFIRMED"])) as Record<string, boolean>,
    [reqs, s.checklist],
  );
  const questions = audit?.prioritizedQuestions ?? [];
  const chosen = questions.filter((q) => !off.has(q.id));
  const message = composeMessage(chosen, style);
  const md = audit
    ? buildDoc(doc, { source: audit.originalRequest, requirements: reqs, edits: s.edits, checklist: s.checklist, questions: chosen })
    : "";
  const warn = ndaWarning(s.nda, s.mode);

  // Hosted calls need consent every time, because the text leaves the browser.
  const consent = () => s.mode !== "hosted" || window.confirm(hostedConsent(s.provider));

  async function analyze() {
    if (!consent()) return;
    s.setBusy(true);
    s.setError(null);
    try {
      const a = await runAudit(s.source, s.mode, s.provider);
      s.setAudit(s.source, a);
      await s.saveDraft();
    } catch (e) {
      s.setError(errMsg(e));
    } finally {
      s.setBusy(false);
    }
  }

  // Re-analysis: builds the full source (original + all replies + this one), audits it, and compares with the current audit.
  async function checkReply(text: string) {
    if (!audit || !consent()) return;
    s.setBusy(true);
    s.setError(null);
    try {
      const candidate = buildSource(s.base, [...s.replies, text]);
      const next = await runAudit(candidate.source, s.mode, s.provider);
      s.setPending({
        replyText: text.trim(),
        source: candidate.source,
        segments: candidate.segments,
        audit: next,
        changes: diffAudits(audit, next),
        conflicts: detectConflicts(next, candidate.segments),
        scoreBefore: audit.readinessScore,
        scoreAfter: next.readinessScore,
      });
    } catch (e) {
      s.setError(errMsg(e));
    } finally {
      s.setBusy(false);
    }
  }

  async function applyReply() {
    s.applyPending();
    await s.saveDraft();
  }

  async function copyRich() {
    const html = toHtml(md);
    try {
      await navigator.clipboard.write([new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([toPlainText(md)], { type: "text/plain" }),
      })]);
    } catch {
      await navigator.clipboard.writeText(toPlainText(md));
    }
  }

  function downloadMd() {
    const url = URL.createObjectURL(new Blob([md], { type: "text/markdown" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc}.md`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function toggleQ(id: string) {
    setOff((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-indigo-50/40 to-violet-50/40">
      <Rail />
      <main className="mx-auto max-w-6xl space-y-6 p-4 md:p-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-2xl font-bold text-transparent">BriefReady</h1>
            <p className="text-sm text-slate-500">Studio · evidence-grounded scope audit</p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <Badge tone={s.mode === "offline" ? "CONFIRMED" : "info"} className="px-3 py-1" data-testid="mode-badge">{PRIVACY_COPY[s.mode].label}</Badge>
            <select aria-label="Privacy mode" value={s.mode}
              onChange={async (e) => {
                const m = e.target.value as "offline" | "hosted";
                s.setMode(m);
                if (m === "hosted") await s.loadDraft();
                else await s.endSession();
              }}
              className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">
              <option value="offline">Offline</option>
              <option value="hosted">Hosted AI</option>
            </select>
            {s.mode === "hosted" && (
              <select aria-label="Provider" value={s.provider} onChange={(e) => s.setProvider(e.target.value as Provider)} className="rounded-lg border border-slate-300 bg-white px-2 py-1.5">
                <option value="google">{PROVIDER_LABEL.google}</option>
                <option value="openai">{PROVIDER_LABEL.openai}</option>
              </select>
            )}
            <Button size="sm" variant="outline" onClick={() => s.endSession()}>End session</Button>
          </div>
        </header>
        <p className="text-sm text-slate-600">{PRIVACY_COPY[s.mode].note}</p>

        <Card className="space-y-4 p-6">
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={s.nda} onChange={(e) => s.setNda(e.target.checked)} />
            This message is covered by an NDA
          </label>
          {warn && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              <span>{warn}</span>
              <Button size="sm" variant="outline" onClick={() => s.setMode("offline")}>Switch to offline</Button>
            </div>
          )}
          {s.error && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">{s.error}</p>}
          <label htmlFor="src" className="block text-sm font-medium">
            Client message {audit && <span className="font-normal text-slate-500">(original is locked · add replies below)</span>}
          </label>
          <textarea id="src" readOnly={!!audit} value={audit ? s.base : s.source}
            onChange={(e) => s.setSource(e.target.value)}
            placeholder="Paste an email, WhatsApp thread or short description"
            className="h-32 w-full rounded-xl border border-slate-300 p-3 text-sm read-only:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-indigo-200" />
          <div className="flex gap-2">
            {!audit ? (
              <Button disabled={!s.source.trim() || s.busy} onClick={analyze}>{s.busy ? "Analyzing…" : "Analyze Brief"}</Button>
            ) : (
              <Button variant="outline" onClick={() => s.endSession()}>Clear</Button>
            )}
          </div>
        </Card>

        {audit && score && explanation && (
          <>
            <div id="overview">
              <Dashboard audit={audit} explanation={explanation} history={s.history} segments={segments} />
            </div>

            <Card className="space-y-4 p-6">
              <h2 className={section}>Why this score</h2>
              <ScoreExplain ex={explanation} />
            </Card>

            <section className="grid gap-6 lg:grid-cols-2">
              <Card id="evidence" className="space-y-3 p-6">
                <h2 className={section}>Source evidence</h2>
                <SourceEvidence source={audit.originalRequest} segments={segments} reqs={reqs} selectedId={s.selectedId} onSelect={s.select} />
              </Card>
              <Card className="p-6">
                <h2 className={`${section} mb-3`}>Requirements</h2>
                <RequirementsPanel reqs={reqs} selectedId={s.selectedId} onSelect={s.select} />
                <p className="mt-3 text-xs text-slate-500">A matching quote proves the text exists, not that the status is right. Review each item.</p>
              </Card>
            </section>

            <Card id="replies" className="space-y-4 p-6">
              <h2 className={section}>Client replies</h2>
              <p className="text-sm text-slate-500">Each reply becomes a new source segment. Items change status only when the reply gives verbatim evidence, and you confirm before anything changes.</p>
              <ReplyPanel busy={s.busy} pending={s.pending} replies={s.replies}
                onCheck={checkReply} onApply={applyReply} onDiscard={() => s.setPending(null)} />
            </Card>

            <section className="grid gap-6 lg:grid-cols-2">
              <Card id="sow" className="space-y-3 p-6">
                <h2 className={section}>Statement of work</h2>
                <p className="text-xs text-slate-500">Regenerated from the latest audit. Your edits are kept where the line still exists.</p>
                <BriefEditor requirements={reqs} edits={s.edits} done={done}
                  canUndo={s.past.length > 0} canRedo={s.future.length > 0}
                  onEdit={s.edit} onToggle={s.toggle} onUndo={s.undo} onRedo={s.redo} />
              </Card>
              <div className="space-y-6">
                <Card className="space-y-3 p-6">
                  <h2 className={section}>Questions for the client</h2>
                  <QuestionsPanel questions={questions} off={off} onToggle={toggleQ} style={style} onStyle={setStyle}
                    message={message} onCopy={() => navigator.clipboard.writeText(message)} />
                </Card>
                <Card id="export" className="space-y-3 p-6">
                  <h2 className={section}>Export</h2>
                  <ExportPanel doc={doc} onDoc={setDoc}
                    onMarkdown={downloadMd}
                    onRich={copyRich}
                    onSlack={() => navigator.clipboard.writeText(toSlack(md))}
                    onPlain={() => navigator.clipboard.writeText(toPlainText(md))}
                    onPdf={() => toPdf(md, `${doc}.pdf`)} />
                </Card>
              </div>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
