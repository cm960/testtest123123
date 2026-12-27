import type { ReactNode } from "react";
import { todayOf, type Person } from "./data";

const line = { stroke: "#1B2559", strokeWidth: 2.5, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };

export function Guide({ goal, mem }: { goal: ReactNode; mem: Record<string, unknown> }) {
  const day = todayOf(mem);
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-2.5 shadow-[3px_3px_0_#1B2559]">
      <p className="flex items-start gap-2">
        <span className="shrink-0 font-bold">🎯 목표</span>
        <span>{goal}</span>
      </p>
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E4F8D3] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

/** 약국 손님 */
export function Guest({ p, className = "" }: { p: Person; className?: string }) {
  const hair = p.age > 65 ? "#C9CEDA" : p.age > 40 ? "#4A3B3B" : "#2B2233";
  const kid = p.age < 12;
  return (
    <svg viewBox="0 0 80 84" className={className} aria-hidden>
      <g transform={kid ? "translate(8 16) scale(.8)" : undefined}>
        {p.female && <path d="M17 36 Q13 60 21 64 H59 Q67 60 63 36 Z" fill={hair} {...line} />}
        <path d="M9 86 Q11 62 32 61 H48 Q69 62 71 86 Z" fill={p.shirt} {...line} />
        <path d="M33 60 Q40 69 47 60" fill="#FFDFC4" {...line} />
        <circle cx="40" cy="38" r="22" fill="#FFDFC4" {...line} />
        <path d={p.female ? "M18 38 Q16 14 40 14 Q64 14 62 38 Q52 32 48 23 Q36 34 18 38 Z" : "M18 33 Q17 13 40 13 Q63 13 62 33 Q55 28 51 23 Q38 28 28 23 Q23 28 18 33 Z"} fill={hair} {...line} />
        <circle cx="32" cy="41" r="2.5" fill="#1B2559" />
        <circle cx="48" cy="41" r="2.5" fill="#1B2559" />
        <path d="M35 50 q5 3 10 0" fill="none" {...line} />
        {p.age > 65 && <path d="M24 41 a8 7 0 1 0 16 0 a8 7 0 1 0 -16 0 M40 41 a8 7 0 1 0 16 0 a8 7 0 1 0 -16 0" fill="none" {...line} strokeWidth={1.8} />}
      </g>
    </svg>
  );
}

export function Who({ p, sub, n, total }: { p: Person; sub: string; n: number; total: number }) {
  return (
    <div className="flex items-center gap-4">
      <Guest p={p} className="w-20 shrink-0" />
      <div>
        <p className="text-sm text-[#1B2559]/70">
          손님 {n} / {total}
        </p>
        <p className="text-xl font-bold">
          {p.name} 님, {p.age}세
        </p>
        <p>{sub}</p>
      </div>
    </div>
  );
}

export type PillLook = { color: string; shape: "round" | "oval" | "capsule" };

/** 알약 그림. big이면 용량이 큰 알 */
export function Pill({ look, big, className = "" }: { look: PillLook; big?: boolean; className?: string }) {
  const s = big ? 1.15 : 0.85;
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden>
      <g transform={`translate(20 20) rotate(-20) scale(${s})`} {...line} strokeWidth={2 / s}>
        {look.shape === "round" && (
          <>
            <circle r="11" fill={look.color} />
            <path d="M-7 0 H7" />
          </>
        )}
        {look.shape === "oval" && <ellipse rx="15" ry="8.5" fill={look.color} />}
        {look.shape === "capsule" && (
          <>
            <rect x="-15" y="-7" width="30" height="14" rx="7" fill="#fff" />
            <path d="M0 -7 H8 A7 7 0 0 1 8 7 H0 Z" fill={look.color} />
          </>
        )}
      </g>
    </svg>
  );
}
