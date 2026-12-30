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

const empty: All = {};
let cache = empty;
let stored: string | null | undefined;
const listeners = new Set<() => void>();

function read(): All {
  let raw: string | null;
  try {
    raw = localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (raw === stored) return cache;

  stored = raw;
  try {
    const parsed = raw ? JSON.parse(raw) : null;
    cache = parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : empty;
  } catch {
    cache = empty;
  }
  return cache;
}

/** 저장하고, 최고 기록이 바뀌었으면 true */
export async function saveJournal(j: Journal): Promise<boolean> {
  const save = () => {
    const cur = read();
    const best = cur[j.jobId]?.best;
    const isBest = !best || j.score > best.score;
    cache = { ...cur, [j.jobId]: { best: isBest ? j : best, last: j } };
    try {
      const raw = JSON.stringify(cache);
      localStorage.setItem(KEY, raw);
      stored = raw;
    } catch {}
    return isBest;
  };

  // 다른 탭과 동시에 퇴근해도 읽기와 쓰기가 한 번에 진행된다.
  let isBest: boolean;
  try {
    isBest = await (navigator.locks ? navigator.locks.request(KEY, save) : save());
  } catch {
    isBest = save();
  }
  listeners.forEach((listener) => listener());
  return isBest;
}

function subscribe(listener: () => void) {
  const onStorage = (event: StorageEvent) => {
    if (event.key === KEY || event.key === null) listener();
  };
  listeners.add(listener);
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function useJournals(): All {
  return useSyncExternalStore(subscribe, read, () => empty);
}

/** 점수는 성과 그대로. 체력이 40 아래로 떨어진 만큼, 스트레스가 60을 넘은 만큼 절반씩만 깎인다. */
export function gradeOf(s: Stats) {
  const tired = Math.max(0, 40 - s.hp) / 2;
  const burnt = Math.max(0, s.stress - 60) / 2;
  const score = Math.max(0, Math.round(s.perf - tired - burnt));
  const grade = score >= 90 ? "전설의 프로" : score >= 70 ? "믿음직한 베테랑" : score >= 50 ? "씩씩한 신입" : "견습생";
  return { score, grade };
}
