import type { ReactNode } from "react";

/** 실습 화면 맨 위에 늘 떠 있는 안내: 목표 한 줄 + 지금 할 일 한 줄 */
export function Guide({ goal, now, tone = "info" }: { goal: ReactNode; now: ReactNode; tone?: "info" | "good" | "warn" }) {
  const nowColor = tone === "good" ? "bg-[#1E8E55]" : tone === "warn" ? "bg-[#E0412E]" : "bg-[#3A7BFF]";
  return (
    <div className="overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-white shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2 px-4 py-2 text-sm">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span className="text-[#1B2559]/85">{goal}</span>
      </p>
      <p key={String(now)} className={`slide-in flex items-start gap-2 px-4 py-2.5 font-semibold text-white ${nowColor}`} aria-live="polite">
        <span className="shrink-0">👉 지금</span>
        <span>{now}</span>
      </p>
    </div>
  );
}
