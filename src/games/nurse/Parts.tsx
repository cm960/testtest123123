import type { ReactNode } from "react";
import { todayOf, type Patient } from "./data";

export function Guide({ goal, mem }: { goal: ReactNode; mem: Record<string, unknown> }) {
  const day = todayOf(mem);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      <span className="rounded-full border-2 border-[#1B2559] bg-[#FFE1EE] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

/** 환자복을 입은 환자. 나이와 상태가 얼굴에 드러난다. */
export function Face({ p, className = "" }: { p: Patient; className?: string }) {
  const s = { stroke: "#1B2559", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  const hair = p.age > 60 ? "#C9CEDA" : p.age > 40 ? "#4A3B3B" : "#2B2233";
  return (
    <svg viewBox="0 0 80 84" className={className} aria-hidden>
      {p.female && <path d={p.age > 60 ? "M15 40 Q12 12 40 11 Q68 12 65 40 Q66 52 58 52 H22 Q14 52 15 40 Z" : "M16 36 Q14 64 22 66 H58 Q66 64 64 36 Z"} fill={hair} {...s} />}
      <path d="M10 84 Q11 62 32 61 H48 Q69 62 70 84 Z" fill="#DDF1F3" {...s} />
      <path d="M32 61 L40 73 L48 61" fill="#FFDFC4" {...s} />
      <circle cx="40" cy="38" r="22" fill={p.temp >= "38" ? "#FFC2AE" : p.odd ? "#F3E3CF" : "#FFDFC4"} {...s} />
      <path d={p.female ? "M18 37 Q17 14 40 14 Q63 14 62 37 Q53 31 49 24 Q37 33 18 37 Z" : "M18 33 Q18 14 40 14 Q62 14 62 33 Q54 27 50 24 Q38 28 28 24 Q22 28 18 33 Z"} fill={hair} {...s} />
      <circle cx="32" cy="41" r="2.5" fill="#1B2559" />
      <circle cx="48" cy="41" r="2.5" fill="#1B2559" />
      <path d={p.odd ? "M34 52 q6 -5 12 0" : "M34 50 q6 4 12 0"} fill="none" {...s} />
      {p.age > 60 && <path d="M25 46 l3 1 M55 46 l-3 1" fill="none" {...s} strokeWidth={1.8} />}
    </svg>
  );
}

export function Who({ p, n, total }: { p: Patient; n: number; total: number }) {
  return (
    <div className="flex items-center gap-4">
      <Face p={p} className="w-20 shrink-0" />
      <div>
        <p className="text-sm text-[#1B2559]/70">
          환자 {n} / {total}
        </p>
        <p className="text-xl font-bold">
          {p.name} 님, {p.age}세
        </p>
        <p>{p.why}</p>
      </div>
    </div>
  );
}
