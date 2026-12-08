import type { ReactNode } from "react";

/** 실습 화면 맨 위에 늘 떠 있는 목표 한 줄 */
export function Guide({ goal, action }: { goal: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      {action}
    </div>
  );
}
