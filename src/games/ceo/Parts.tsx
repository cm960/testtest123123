import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** wave: 주문이 출렁이는 폭, cost: 텀블러 하나 만드는 돈, hp: 더 드는 체력 */
export type Day = { emoji: string; name: string; wave: number; cost: number; hp: number };
const days: Day[] = [
  { emoji: "📈", name: "입소문이 난 달", wave: 21, cost: 6000, hp: 4 },
  { emoji: "🔩", name: "재료값이 오른 달", wave: 15, cost: 7500, hp: 3 },
  { emoji: "🥊", name: "경쟁 회사가 생긴 달", wave: 19, cost: 6500, hp: 4 },
  { emoji: "✈️", name: "출장에서 막 돌아온 날", wave: 16, cost: 6000, hp: 7 },
  { emoji: "🏢", name: "평소 같은 달", wave: 15, cost: 6000, hp: 2 },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E6ECF5] px-3 py-0.5 text-sm font-semibold">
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
    const step = (now: number) => {
      const dt = Math.min(0.1, (now - was) / 1000);
      was = now;
      latest.current(dt);
      id = requestAnimationFrame(step);
    };
    id = requestAnimationFrame(step);
    return () => cancelAnimationFrame(id);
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

/** 작은 화면에서 조작 버튼까지 한눈에 보이게, 나타날 때 스스로 위로 올라온다 */
export function Board({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (window.innerWidth < 640 || window.innerHeight < 760) box.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div ref={box} className="scroll-mt-28">
      {children}
    </div>
  );
}
