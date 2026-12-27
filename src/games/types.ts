import type { ReactNode } from "react";

export type Stats = { hp: number; stress: number; perf: number };
export type NoteKind = "good" | "bad" | "hard";
export type Note = { kind: NoteKind; text: string };

/** 각 근무 단계 화면이 받는 것 */
export type StageProps = {
  stats: Stats;
  /** 체력·스트레스·성과를 바꾼다. 화면에 +-가 잠깐 뜬다. */
  change: (d: Partial<Stats>) => void;
  /** 퇴근 일지에 남는 기록. good=잘한 판단, bad=아쉬운 판단, hard=겪은 고충 */
  note: (kind: NoteKind, text: string) => void;
  /** 이 단계를 끝내고 다음으로 */
  done: () => void;
  /** 단계끼리 주고받는 메모(예: 구조한 사람 수). 하루 동안 유지된다. */
  mem: Record<string, unknown>;
};

export type Stage = {
  time: string; // "07:30"
  title: string; // "오픈 준비"
  brief: string; // 이 단계에서 할 일 한 문장
  goals?: string[]; // 할 일 2~3개, 짧게
  tip: string; // 단계가 끝난 뒤 '현장 한마디'
  skip?: (mem: StageProps["mem"]) => boolean;
  Comp: (p: StageProps) => ReactNode;
};

/** 돌발 상황 카드 하나 */
export type EventCard = {
  emoji: string;
  title: string;
  text: string;
  options: {
    label: string;
    d: Partial<Stats>;
    kind: "good" | "bad" | "ok";
    result: string; // 고른 뒤 바로 보이는 결과
    log?: string; // 퇴근 일지에 남길 문장(없으면 result)
  }[];
  real: string; // 실제로는 이래요
  hard: string; // 이 카드가 보여주는 고충(일지의 '겪은 고충')
};

export const pick = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export const clamp = (n: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, n));

/** 받침에 맞는 조사: josa("소방관", "은", "는") → "소방관은" */
export function josa(word: string, withBatchim: string, without: string) {
  const c = word.charCodeAt(word.length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0;
  return word + (has ? withBatchim : without);
}
/** 으로/로: ㄹ 받침은 '로' */
export function ro(word: string) {
  const c = word.charCodeAt(word.length - 1);
  const jong = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0;
  return word + (jong === 0 || jong === 8 ? "로" : "으로");
}
