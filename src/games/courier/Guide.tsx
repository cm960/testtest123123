import type { ReactNode } from "react";
import { WEATHER, type Day } from "./data";

/** 실습 화면 맨 위: 목표 한 줄 + 오늘 날씨 */
export function Guide({ goal, day, action }: { goal: ReactNode; day?: Day; action?: ReactNode }) {
  const w = day ? WEATHER[day.weather] : null;
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      <div className="flex items-center gap-2">
        {w && (
          <span className="rounded-full border-2 border-[#1B2559] bg-[#F3F6FF] px-2.5 py-0.5 text-xs font-bold" title={w.line}>
            {w.emoji} {w.name}
          </span>
        )}
        {action}
      </div>
    </div>
  );
}
