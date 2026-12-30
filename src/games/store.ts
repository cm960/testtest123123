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
type All = Record<string, { best: Journal; last: Journal }>;

const empty: All = {};
let cache = readLegacy();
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

function readLegacy(): All {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : empty;
  } catch {
    return empty;
  }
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

function mergeLegacy(current: All, legacy: All): All {
  let merged = current;
  for (const [id, entry] of Object.entries(legacy)) {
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
        const legacy = mergeLegacy(readLegacy(), unsaved);
        result = use(mergeLegacy(current.result ?? empty, legacy), journals);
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
    next = mergeLegacy(cache, readLegacy());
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
    const save = () => {
      const saved = updateJournal(mergeLegacy(cache, readLegacy()), j);
      try {
        localStorage.setItem(KEY, JSON.stringify(saved.next));
      } catch {
        // Keep the journal available for this page if browser storage is blocked.
        unsaved = updateJournal(unsaved, j).next;
      }
      refreshId += 1;
      publish(saved.next);
      return saved.isBest;
    };
    try {
      return navigator.locks ? await navigator.locks.request(KEY, save) : save();
    } catch {
      return save();
    }
  }
  updates?.postMessage(null);
  await refreshJournals();
  return isBest;
}

updates?.addEventListener("message", () => void refreshJournals());
if (typeof window !== "undefined") {
  window.addEventListener("focus", () => void refreshJournals());
  window.addEventListener("storage", (event) => {
    if (event.key === KEY || event.key === null) void refreshJournals();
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
