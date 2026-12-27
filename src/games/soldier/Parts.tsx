import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** rain이 클수록 강물이 빨리 불고, light가 작을수록 밤에 불빛이 좁다. */
export type Day = { emoji: string; name: string; rain: number; light: number; hp: number };
const days: Day[] = [
  { emoji: "🌧️", name: "장맛비", rain: 1.12, light: 11, hp: 3 },
  { emoji: "🥵", name: "폭염", rain: 0.95, light: 13, hp: 6 },
  { emoji: "🌫️", name: "짙은 안개", rain: 1, light: 9.5, hp: 3 },
  { emoji: "🌀", name: "태풍이 지난 뒤", rain: 1.18, light: 12, hp: 4 },
  { emoji: "⛅", name: "비 갠 날", rain: 1, light: 13, hp: 2 },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#F3EACF] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

/** on인 동안 ms마다 가장 최근의 fn을 부른다 */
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
