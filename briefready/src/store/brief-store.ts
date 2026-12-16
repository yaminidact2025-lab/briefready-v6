import { create } from "zustand";
import { get as idbGet, set as idbSet, del as idbDel } from "idb-keyval";
import type { BriefAuditResult } from "@/lib/schema";
import type { PrivacyMode, Provider } from "@/lib/privacy";
import { diffAudits, type Change, type Conflict, type Segment } from "@/lib/reply";
import { historyPoint, type HistoryPoint } from "@/lib/scoring/history";

const DRAFT_KEY = "briefready:draft";
const HISTORY_LIMIT = 50;

export interface Snapshot { edits: Record<string, string>; checklist: Record<string, boolean> }

export interface Pending {
  replyText: string;
  source: string;
  segments: Segment[];
  audit: BriefAuditResult;
  changes: Change[];
  conflicts: Conflict[];
  scoreBefore: number;
  scoreAfter: number;
}

interface State extends Snapshot {
  mode: PrivacyMode;
  provider: Provider;
  nda: boolean;
  source: string;          // text typed before the first audit
  base: string;            // original client message, never changed after analysis
  replies: string[];       // client replies, in the order they were applied
  audit: BriefAuditResult | null;
  pending: Pending | null;
  past: Snapshot[];
  future: Snapshot[];
  selectedId: string | null;
  error: string | null;
  busy: boolean;
  history: HistoryPoint[];
  setMode: (m: PrivacyMode) => void;
  setProvider: (p: Provider) => void;
  setNda: (v: boolean) => void;
  setSource: (s: string) => void;
  setBusy: (b: boolean) => void;
  setError: (e: string | null) => void;
  select: (id: string | null) => void;
  setAudit: (base: string, a: BriefAuditResult) => void;
  setPending: (p: Pending | null) => void;
  applyPending: () => void;
  edit: (id: string, text: string) => void;
  toggle: (id: string) => void;
  undo: () => void;
  redo: () => void;
  reset: () => void;
  saveDraft: () => Promise<void>;
  loadDraft: () => Promise<void>;
  endSession: () => Promise<void>;
}

const snap = (s: Snapshot): Snapshot => ({ edits: s.edits, checklist: s.checklist });
const pushPast = (past: Snapshot[], s: Snapshot) => [...past.slice(-(HISTORY_LIMIT - 1)), snap(s)];
const CLEAN = { edits: {}, checklist: {}, past: [], future: [], pending: null, selectedId: null, error: null, replies: [], base: "", history: [] as HistoryPoint[] };

export const useBrief = create<State>((set, get) => ({
  mode: "offline",
  provider: "google",
  nda: false,
  source: "",
  base: "",
  replies: [],
  audit: null,
  pending: null,
  edits: {},
  checklist: {},
  past: [],
  future: [],
  selectedId: null,
  error: null,
  busy: false,
  history: [],

  setMode: (mode) => set({ mode }),
  setProvider: (provider) => set({ provider }),
  setNda: (nda) => set({ nda }),
  setSource: (source) => set({ source }),
  setBusy: (busy) => set({ busy }),
  setError: (error) => set({ error }),
  select: (selectedId) => set({ selectedId }),

  setAudit: (base, a) => set({ ...CLEAN, base, source: base, audit: a, history: [historyPoint("Original message", a)] }),
  setPending: (pending) => set({ pending }),

  // Confirm a reply: the new audit replaces the old one, the reply is recorded, and edits are kept
  // only for requirement ids that still exist (the SOW is regenerated from the new audit).
  applyPending: () => set((s) => {
    if (!s.pending) return {};
    const ids = new Set(s.pending.audit.requirements.map((r) => r.id));
    const keep = <T,>(o: Record<string, T>) => Object.fromEntries(Object.entries(o).filter(([k]) => ids.has(k))) as Record<string, T>;
    return {
      audit: s.pending.audit,
      replies: [...s.replies, s.pending.replyText],
      history: [...s.history, historyPoint(`Reply ${s.replies.length + 1}`, s.pending.audit)],
      pending: null,
      edits: keep(s.edits),
      checklist: keep(s.checklist),
      past: pushPast(s.past, s),
      future: [],
    };
  }),

  edit: (id, text) => set((s) => ({ past: pushPast(s.past, s), future: [], edits: { ...s.edits, [id]: text } })),

  toggle: (id) => set((s) => {
    const current = s.checklist[id] ?? (s.audit?.requirements.find((r) => r.id === id)?.status === "CONFIRMED");
    return { past: pushPast(s.past, s), future: [], checklist: { ...s.checklist, [id]: !current } };
  }),

  undo: () => set((s) => {
    const prev = s.past[s.past.length - 1];
    if (!prev) return {};
    return { edits: prev.edits, checklist: prev.checklist, past: s.past.slice(0, -1), future: [snap(s), ...s.future] };
  }),

  redo: () => set((s) => {
    const next = s.future[0];
    if (!next) return {};
    return { edits: next.edits, checklist: next.checklist, future: s.future.slice(1), past: pushPast(s.past, s) };
  }),

  reset: () => set({ source: "", audit: null, ...CLEAN }),

  // Offline mode never reaches these.
  saveDraft: async () => {
    const s = get();
    if (s.mode !== "hosted" || !s.audit) return;
    await idbSet(DRAFT_KEY, { audit: s.audit, base: s.base, replies: s.replies, history: s.history, edits: s.edits, checklist: s.checklist });
  },
  loadDraft: async () => {
    if (get().mode !== "hosted") return;
    const d = await idbGet(DRAFT_KEY);
    if (d?.audit) set({ audit: d.audit, base: d.base ?? "", source: d.base ?? "", replies: d.replies ?? [], history: d.history ?? [], edits: d.edits, checklist: d.checklist, past: [], future: [] });
  },
  endSession: async () => {
    await idbDel(DRAFT_KEY);
    set({ source: "", audit: null, ...CLEAN });
  },
}));
