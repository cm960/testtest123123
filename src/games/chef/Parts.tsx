import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** gap: 새 주문이 들어오는 간격(초), stew: 찌개 주문 비율, hp: 더 드는 체력 */
export type Day = { emoji: string; name: string; gap: number; stew: number; hp: number };
const days: Day[] = [
  { emoji: "🌧️", name: "찌개 찾는 비 오는 날", gap: 12, stew: 0.55, hp: 2 },
  { emoji: "🥵", name: "주방이 펄펄 끓는 더위", gap: 12.5, stew: 0.2, hp: 6 },
  { emoji: "👥", name: "단체 손님", gap: 10.5, stew: 0.33, hp: 4 },
  { emoji: "🧑‍🍳", name: "막내가 결근한 날", gap: 11.5, stew: 0.33, hp: 5 },
  { emoji: "🍚", name: "평소 같은 날", gap: 12.5, stew: 0.33, hp: 2 },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#FFE8CF] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

/** on인 동안 매 순간 지난 시간(초)과 함께 가장 최근의 fn을 부른다 */
export function useFrame(on: boolean, fn: (dt: number) => void) {
  const latest = useRef(fn);
  useEffect(() => {
    latest.current = fn;
  });
  useEffect(() => {
    if (!on) return;
    let id = 0;
    let was = performance.now();
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.1, Math.max(0, (now - was) / 1000));
      was = now;
      if (!document.hidden) latest.current(dt);
    };
    const step = () => {
      tick();
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    // 화면 갱신 신호가 멈추거나 느린 컴퓨터에서도 게임이 서지 않게 타이머로 이어 간다
    const spare = window.setInterval(() => {
      if (performance.now() - was > 45) tick();
    }, 25);
    return () => {
      cancelAnimationFrame(id);
      window.clearInterval(spare);
    };
  }, [on]);
}

export function TimeBar({ left, total }: { left: number; total: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-3 flex-1 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
        <div className={`h-full ${left < total * 0.25 ? "bg-[#E0412E]" : "bg-[#3A7BFF]"}`} style={{ width: `${Math.max(0, (left / total) * 100)}%` }} />
      </div>
      <span className="w-12 text-right font-semibold tabular-nums">{Math.max(0, Math.ceil(left))}초</span>
    </div>
  );
}
