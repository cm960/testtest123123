import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** need=알맞은 흙 수분(0~1), dry=마르는 속도, ripen=익는 속도, mold=곰팡이 잎 비율, hp=날씨 탓에 더 드는 체력 */
export type Day = { emoji: string; name: string; need: number; dry: number; ripen: number; mold: number; hp: number; line: string };
const days: Day[] = [
  { emoji: "☀️", name: "맑음", need: 0.62, dry: 1, ripen: 1, mold: 0.3, hp: 2, line: "일하기 좋은 날" },
  { emoji: "🌧️", name: "장마", need: 0.5, dry: 0.5, ripen: 0.85, mold: 0.7, hp: 3, line: "물은 조금만, 곰팡이 조심" },
  { emoji: "🥵", name: "폭염", need: 0.72, dry: 1.7, ripen: 1.35, mold: 0.2, hp: 6, line: "흙이 빨리 마르고 열매가 빨리 익어요" },
  { emoji: "🌵", name: "가뭄", need: 0.7, dry: 1.4, ripen: 1.1, mold: 0.15, hp: 4, line: "물이 귀한 날" },
  { emoji: "🌀", name: "태풍 예보", need: 0.6, dry: 0.9, ripen: 1, mold: 0.4, hp: 4, line: "내일 태풍, 오늘 안에 거둬요" },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E3F3D6] px-3 py-0.5 text-sm font-semibold">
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

/** 토마토 열매. r=익은 정도 0~1.2 */
export const ORANGE_RIPENESS = 0.35;
export const RED_RIPENESS = 0.6;

export function Tomato({ r, size = 22 }: { r: number; size?: number }) {
  const c = r < ORANGE_RIPENESS ? "#8CC26B" : r < RED_RIPENESS ? "#F2B84B" : r < 0.88 ? "#E5473A" : r < 1 ? "#B4352C" : "#7A2A25";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="13.5" r="9.5" fill={c} stroke="#1B2559" strokeWidth="1.6" />
      <path d="M12 4.5 L10 7.5 M12 4.5 L14 7.5 M12 4.5 L8 6 M12 4.5 L16 6" stroke="#3E6238" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="9" cy="10.5" r="1.6" fill="#fff" opacity=".45" />
    </svg>
  );
}
