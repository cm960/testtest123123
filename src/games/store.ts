import { useSyncExternalStore } from "react";
import type { Note, Stats } from "./types";

/** 직업 하나를 끝냈을 때 남는 퇴근 일지. 이 기기에만 저장된다. */
export type Journal = {
  jobId: string;
  date: string; // ISO
  stats: Stats;
  score: number;
  grade: string;
  notes: Note[];
  skippedStageTimes?: string[];
};

const KEY = "job-shift-journals";
const JOURNALS = "journals";
const FALLBACK_PREFIX = `${KEY}:fallback:`;
type Saved = { best: Journal; last: Journal };
type All = Record<string, Saved>;

const empty: All = {};
let cache = readLocal().all;
let unsaved = empty;
let refreshId = 0;
const listeners = new Set<() => void>();
const updates = openUpdates();

function openUpdates() {
  try {
    return typeof window === "undefined" ? null : new BroadcastChannel(KEY);
  } catch {
    return null;
  }
}

function readLocalValue<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function readLocal(jobId?: string) {
  const legacy = readLocalValue<All>(KEY);
  let all = legacy && typeof legacy === "object" && !Array.isArray(legacy) ? legacy : empty;
  const superseded: string[] = [];
  try {
    for (let index = 0; index < localStorage.length; index++) {
      const key = localStorage.key(index);
      if (!key?.startsWith(FALLBACK_PREFIX)) continue;
      const saved = readLocalValue<Saved>(key);
      if (!saved?.best || typeof saved.last?.jobId !== "string") continue;
      const id = saved.last.jobId;
      all = mergeJournals(all, { [id]: saved });
      if (id === jobId) superseded.push(key);
    }
  } catch {
    // Browser storage can be unavailable.
  }
  return { all, superseded };
}

function publish(next: All) {
  if (next === cache) return;
  cache = next;
  listeners.forEach((listener) => listener());
}

function updateJournal(all: All, journal: Journal) {
  const previous = all[journal.jobId];
  const isBest = !previous?.best || journal.score > previous.best.score;
  const last = !previous?.last || journal.date >= previous.last.date ? journal : previous.last;
  const next = { ...all, [journal.jobId]: { best: isBest ? journal : previous.best, last } };
  return { next, isBest };
}

function mergeJournals(current: All, incoming: All): All {
  let merged = current;
  for (const [id, entry] of Object.entries(incoming)) {
    if (!entry?.best || !entry.last) continue;
    const saved = current[id];
    const best = !saved || entry.best.score > saved.best.score ? entry.best : saved.best;
    const last = !saved || entry.last.date > saved.last.date ? entry.last : saved.last;
    if (saved?.best === best && saved.last === last) continue;
    if (merged === current) merged = { ...current };
    merged[id] = { best, last };
  }
  return merged;
}

async function withJournals<T>(
  mode: IDBTransactionMode,
  use: (current: All, store: IDBObjectStore) => T,
): Promise<T> {
  const db = await new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open(KEY);
    open.onupgradeneeded = () => open.result.createObjectStore(JOURNALS);
    open.onsuccess = () => resolve(open.result);
    open.onerror = () => reject(open.error);
  });
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(JOURNALS, mode);
      const journals = transaction.objectStore(JOURNALS);
      let result: T;
      transaction.oncomplete = () => resolve(result);
      transaction.onabort = () => reject(transaction.error);
      const current = journals.get(KEY);
      current.onsuccess = () => {
        const local = mergeJournals(readLocal().all, unsaved);
        result = use(mergeJournals(current.result ?? empty, local), journals);
      };
    });
  } finally {
    db.close();
  }
}

async function refreshJournals() {
  const id = ++refreshId;
  let next: All;
  try {
    next = await withJournals("readonly", (current) => current);
  } catch {
    next = mergeJournals(cache, readLocal().all);
  }
  if (id === refreshId) publish(next);
}

/** 저장하고, 최고 기록이 바뀌었으면 true */
export async function saveJournal(j: Journal): Promise<boolean> {
  let isBest: boolean;
  try {
    // IndexedDB serializes read–modify–write transactions across tabs.
    isBest = await withJournals("readwrite", (current, journals) => {
      const saved = updateJournal(current, j);
      journals.put(saved.next, KEY);
      return saved.isBest;
    });
  } catch {
    const { all, superseded } = readLocal(j.jobId);
    const saved = updateJournal(mergeJournals(cache, all), j);
    try {
      // Separate slots prevent concurrent tabs from overwriting each other.
      const id = crypto.getRandomValues(new Uint32Array(4)).join("-");
      localStorage.setItem(FALLBACK_PREFIX + id, JSON.stringify(saved.next[j.jobId]));
      for (const key of superseded) localStorage.removeItem(key);
    } catch {
      // Keep the journal available for this page if browser storage is blocked.
      unsaved = updateJournal(unsaved, j).next;
    }
    refreshId += 1;
    publish(saved.next);
    return saved.isBest;
  }
  updates?.postMessage(null);
  await refreshJournals();
  return isBest;
}

updates?.addEventListener("message", () => void refreshJournals());
if (typeof window !== "undefined") {
  window.addEventListener("focus", () => void refreshJournals());
  window.addEventListener("storage", (event) => {
    if (event.key === null || event.key === KEY || event.key.startsWith(FALLBACK_PREFIX)) void refreshJournals();
  });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) void refreshJournals();
  return () => { listeners.delete(listener); };
}

export function useJournals(): All {
  return useSyncExternalStore(subscribe, () => cache, () => empty);
}

/** 점수는 성과 그대로. 체력이 40 아래로 떨어진 만큼, 스트레스가 60을 넘은 만큼 절반씩만 깎인다. */
export function gradeOf(s: Stats) {
  const tired = Math.max(0, 40 - s.hp) / 2;
  const burnt = Math.max(0, s.stress - 60) / 2;
  const score = Math.max(0, Math.round(s.perf - tired - burnt));
  const grade = score >= 90 ? "전설의 프로" : score >= 70 ? "믿음직한 베테랑" : score >= 50 ? "씩씩한 신입" : "견습생";
  return { score, grade };
}
