import type { ReactNode } from "react";
import { todayOf } from "./data";

/** 실습 화면 맨 위: 목표 한 줄 + 오늘의 반 분위기 */
export function Guide({ goal, mem }: { goal: ReactNode; mem: Record<string, unknown> }) {
  const day = todayOf(mem);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E9E1FF] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

/** "1/2" 같은 글자를 세로 분수로 그린다 */
export function Math({ text }: { text: string }) {
  return (
    <>
      {text.split(/(\d+\/\d+)/).map((part, i) => {
        const m = part.match(/^(\d+)\/(\d+)$/);
        if (!m) return part;
        return (
          <span key={i} role="img" aria-label={`${m[2]}분의 ${m[1]}`} className="mx-1 inline-flex flex-col items-center align-middle text-[0.85em] leading-none tabular-nums">
            <span className="border-b-2 border-current px-1 pb-0.5">{m[1]}</span>
            <span className="px-1 pt-0.5">{m[2]}</span>
          </span>
        );
      })}
    </>
  );
}
