import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** cars=차가 몰리는 정도, walk=보행자 빈도, crowd=화면 속 사람 수, light=손전등 반지름, hp=더 드는 체력 */
export type Day = { emoji: string; name: string; cars: number; walk: number; crowd: number; light: number; hp: number; line: string };
const days: Day[] = [
  { emoji: "🌤️", name: "조용한 평일", cars: 1, walk: 1, crowd: 5, light: 60, hp: 2, line: "그래도 신고는 쉬지 않아요" },
  { emoji: "🌧️", name: "비 오는 날", cars: 1.3, walk: 0.8, crowd: 5, light: 48, hp: 3, line: "길이 막히고 사고가 늘어요" },
  { emoji: "🎉", name: "동네 축제", cars: 1.1, walk: 1.6, crowd: 7, light: 60, hp: 4, line: "사람이 많아요" },
  { emoji: "🌙", name: "금요일", cars: 1.15, walk: 1.2, crowd: 6, light: 52, hp: 4, line: "밤이 길어요" },
  { emoji: "🥵", name: "폭염", cars: 0.9, walk: 0.9, crowd: 5, light: 60, hp: 6, line: "길에 서 있기만 해도 지쳐요" },
];
export const todayOf = (mem: Record<string, unknown>) => (mem.day ??= pick(days)) as Day;

export function Guide({ goal, mem }: { goal: ReactNode; mem: Record<string, unknown> }) {
  const day = todayOf(mem);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E2E9FF] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

export function useTick(on: boolean, ms: number, fn: () => void) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => {
    if (!on) return;
    const t = window.setInterval(() => latest.current(), ms);
    return () => window.clearInterval(t);
  }, [on, ms]);
}

export function TimeBar({ left, total }: { left: number; total: number }) {
  const s = Math.max(0, Math.ceil(left));
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
        <div className={`h-full ${left < total * 0.25 ? "bg-[#E0412E]" : "bg-[#3A7BFF]"}`} style={{ width: `${Math.max(0, (left / total) * 100)}%` }} />
      </div>
      <span className="w-12 text-right font-semibold tabular-nums">{s}초</span>
    </div>
  );
}

/** 사람 그림. 모자·윗옷·가방 조합으로 구분한다 */
export type Look = { hat: string | null; top: string; bag: boolean };
export const HATS = [
  { v: "#E0412E", name: "빨간 모자" },
  { v: "#3A7BFF", name: "파란 모자" },
  { v: "#F2C14E", name: "노란 모자" },
  { v: null, name: "모자 없음" },
];
export const TOPS = [
  { v: "#2B2F3A", name: "검은 옷" },
  { v: "#F4F4F4", name: "흰 옷" },
  { v: "#3E8E55", name: "초록 옷" },
];
export const describe = (l: Look) => `${HATS.find((h) => h.v === l.hat)!.name} · ${TOPS.find((t) => t.v === l.top)!.name} · ${l.bag ? "가방 있음" : "가방 없음"}`;

export function Person({ look, size = 48 }: { look: Look; size?: number }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="0 0 40 56" aria-hidden>
      <circle cx="20" cy="12" r="8" fill="#F1C9A5" stroke="#1B2559" strokeWidth="1.5" />
      {look.hat && <path d="M10 10 Q20 -2 30 10 Z" fill={look.hat} stroke="#1B2559" strokeWidth="1.5" />}
      <rect x="10" y="20" width="20" height="20" rx="4" fill={look.top} stroke="#1B2559" strokeWidth="1.5" />
      <rect x="12" y="40" width="7" height="14" rx="2" fill="#4A5FA8" stroke="#1B2559" strokeWidth="1.5" />
      <rect x="21" y="40" width="7" height="14" rx="2" fill="#4A5FA8" stroke="#1B2559" strokeWidth="1.5" />
      {look.bag && <rect x="29" y="26" width="9" height="11" rx="2" fill="#8A5A3C" stroke="#1B2559" strokeWidth="1.5" />}
    </svg>
  );
}
