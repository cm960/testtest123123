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
type All = Record<string, { best: Journal; last: Journal }>;

let cache: All | null = null;
const listeners = new Set<() => void>();

function read(): All {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    cache = {};
  }
  return cache!;
}

/** 저장하고, 최고 기록이 바뀌었으면 true */
export function saveJournal(j: Journal): boolean {
  const cur = read();
  const prev = cur[j.jobId];
  const isBest = !prev || j.score > prev.best.score;
  cache = { ...cur, [j.jobId]: { best: isBest ? j : prev.best, last: j } };
  try {
    localStorage.setItem(KEY, JSON.stringify(cache));
  } catch {}
  listeners.forEach((l) => l());
  return isBest;
}

export function useJournals(): All {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    read,
    () => ({}),
  );
}

export function gradeOf(s: Stats) {
  const score = Math.round(s.perf * 0.7 + s.hp * 0.15 + (100 - s.stress) * 0.15);
  const grade = score >= 85 ? "전설의 프로" : score >= 70 ? "믿음직한 베테랑" : score >= 50 ? "씩씩한 신입" : "견습생";
  return { score, grade };
}
