import { useEffect, useRef, type ReactNode } from "react";
import { pick } from "../types";

/** cars=차가 몰리는 정도, crowd=화면 속 사람 수, drunk=밤에 술 마신 운전자 비율, hp=더 드는 체력 */
export type Day = { emoji: string; name: string; cars: number; crowd: number; drunk: number; hp: number; line: string };
const days: Day[] = [
  { emoji: "🌤️", name: "조용한 평일", cars: 1, crowd: 5, drunk: 0.35, hp: 2, line: "그래도 신고는 쉬지 않아요" },
  { emoji: "🌧️", name: "비 오는 날", cars: 1.3, crowd: 5, drunk: 0.35, hp: 3, line: "길이 미끄럽고 사고가 늘어요" },
  { emoji: "🎉", name: "동네 축제", cars: 1.1, crowd: 7, drunk: 0.5, hp: 4, line: "사람이 많아요" },
  { emoji: "🌙", name: "금요일", cars: 1.15, crowd: 6, drunk: 0.6, hp: 4, line: "밤이 길어요" },
  { emoji: "🥵", name: "폭염", cars: 0.9, crowd: 5, drunk: 0.35, hp: 6, line: "길에 서 있기만 해도 지쳐요" },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#E2E9FF] px-3 py-0.5 text-sm font-semibold">
        {day.emoji} {day.name}
      </span>
    </div>
  );
}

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

/** 매 화면마다 지난 시간(초)을 넘겨 준다. 탭이 숨겨지면 멈춘다. */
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
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [on]);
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

/** 장면 위에 얹는 시작 안내: 한 줄 + 버튼 */
export function StartCard({ day, children, label, onStart }: { day: Day; children: ReactNode; label: string; onStart: () => void }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-3 shadow-[3px_3px_0_#1B2559]">
      <div>
        <p className="text-xs font-semibold text-[#1B2559]/60">
          {day.emoji} {day.name} · {day.line}
        </p>
        <p className="text-lg font-bold leading-snug">{children}</p>
      </div>
      <button type="button" onClick={onStart} className="rounded-xl border-2 border-[#1B2559] bg-[#3A7BFF] px-4 py-2.5 font-bold text-white shadow-[3px_3px_0_#1B2559] active:translate-y-0.5 active:shadow-[1px_1px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#FFD84D]">
        {label}
      </button>
    </div>
  );
}

/* ---------- 그림 ---------- */

export const CAR_COLORS = ["#F4F6FB", "#E0412E", "#3A7BFF", "#FFD84D", "#8FB3FF", "#2B2F3A", "#A5E37A"];

/** 옆에서 본 승용차. 오른쪽을 향함, 길이 40 */
export function CarSide({ x, y, color, flip = false, skid = false, lights = false, s = 1 }: { x: number; y: number; color: string; flip?: boolean; skid?: boolean; lights?: boolean; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      {skid && (
        <>
          <rect x={-34} y={9} width={16} height={2} fill="#1B2559" opacity={0.45} />
          <rect x={-34} y={13} width={16} height={2} fill="#1B2559" opacity={0.45} />
        </>
      )}
      <path d="M-20 8 L-20 -2 L-13 -2 L-8 -10 L8 -10 L14 -2 L20 -2 L20 8 Z" fill={color} stroke="#1B2559" strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M-7 -8 L-11 -2 L-1 -2 L-1 -8 Z" fill="#DDF3FF" stroke="#1B2559" strokeWidth={1} />
      <path d="M1 -8 L1 -2 L12 -2 L8 -8 Z" fill="#DDF3FF" stroke="#1B2559" strokeWidth={1} />
      <circle cx={-11} cy={9} r={4} fill="#1B2559" />
      <circle cx={11} cy={9} r={4} fill="#1B2559" />
      <circle cx={-11} cy={9} r={1.6} fill="#F4F6FB" />
      <circle cx={11} cy={9} r={1.6} fill="#F4F6FB" />
      {lights && <path d="M20 0 L44 -6 L44 8 Z" fill="#FFF3B0" opacity={0.55} />}
      <rect x={18} y={0} width={2.5} height={3} fill="#FFF3B0" />
      <rect x={-20.5} y={0} width={2.5} height={3} fill="#E0412E" />
    </g>
  );
}

/** 앞에서 본 경찰. 발이 (x, y)에 닿음, 키 44 */
export function Cop({ x, y, arm = false, baton = false }: { x: number; y: number; arm?: boolean; baton?: boolean }) {
  return (
    <g transform={`translate(${x} ${y - 44})`}>
      <rect x={-7} y={28} width={6} height={16} rx={2} fill="#1B2559" />
      <rect x={1} y={28} width={6} height={16} rx={2} fill="#1B2559" />
      <rect x={-9} y={14} width={18} height={16} rx={4} fill="#2F4C9B" stroke="#1B2559" strokeWidth={1.4} />
      <rect x={-2} y={16} width={4} height={10} fill="#1B2559" opacity={0.5} />
      <circle cx={0} cy={8} r={6.5} fill="#F1C9A5" stroke="#1B2559" strokeWidth={1.4} />
      <path d="M-7.5 6 Q0 -2 7.5 6 L8.5 7 L-8.5 7 Z" fill="#1B2559" />
      <rect x={-9} y={6} width={18} height={2} fill="#3A7BFF" />
      {arm ? (
        <>
          <rect x={-15} y={-6} width={5} height={22} rx={2.5} fill="#2F4C9B" stroke="#1B2559" strokeWidth={1.2} transform="rotate(12 -12 16)" />
          <circle cx={-14} cy={-6} r={3.8} fill="#F4F6FB" stroke="#1B2559" strokeWidth={1.2} />
          <rect x={10} y={16} width={5} height={12} rx={2.5} fill="#2F4C9B" stroke="#1B2559" strokeWidth={1.2} />
        </>
      ) : (
        <>
          <rect x={-15} y={16} width={5} height={12} rx={2.5} fill="#2F4C9B" stroke="#1B2559" strokeWidth={1.2} />
          <rect x={10} y={16} width={5} height={12} rx={2.5} fill="#2F4C9B" stroke="#1B2559" strokeWidth={1.2} />
        </>
      )}
      {baton && <rect x={13} y={-2} width={3.5} height={20} rx={1.7} fill="#FF6B5B" stroke="#1B2559" strokeWidth={1} />}
    </g>
  );
}

/** 앞에서 본 아이. 발이 (x, y)에 닿음, 키 26 */
export function Kid({ x, y, top, bag = "#FFD84D", step = 0 }: { x: number; y: number; top: string; bag?: string; step?: number }) {
  const sway = Math.sin(step) * 1.5;
  return (
    <g transform={`translate(${x} ${y - 26})`}>
      <rect x={-7} y={12} width={14} height={9} rx={2} fill={bag} stroke="#1B2559" strokeWidth={1} />
      <rect x={-4.5 + sway} y={18} width={3.5} height={8} rx={1.5} fill="#4A5FA8" />
      <rect x={1 - sway} y={18} width={3.5} height={8} rx={1.5} fill="#4A5FA8" />
      <rect x={-6} y={9} width={12} height={10} rx={3} fill={top} stroke="#1B2559" strokeWidth={1.2} />
      <circle cx={0} cy={5} r={5} fill="#F1C9A5" stroke="#1B2559" strokeWidth={1.2} />
      <path d="M-5 4 Q0 -2 5 4 Z" fill="#3B2A20" />
    </g>
  );
}

/** 사람 그림(앞모습). 모자·윗옷·가방 조합으로 구분한다 */
export type Look = { hat: string | null; top: string; bag: boolean };
export const HATS = [
  { v: "#E0412E", name: "빨간 모자" },
  { v: "#3A7BFF", name: "파란 모자" },
  { v: "#F2C14E", name: "노란 모자" },
  { v: null, name: "모자 없음" },
];
export const TOPS = [
  { v: "#2B2F3A", name: "검은 옷" },
  { v: "#F4F4F4", name: "흰 옷" },
  { v: "#3E8E55", name: "초록 옷" },
];
export const describe = (l: Look) => `${HATS.find((h) => h.v === l.hat)!.name} · ${TOPS.find((t) => t.v === l.top)!.name} · ${l.bag ? "가방 있음" : "가방 없음"}`;
export const sameLook = (a: Look, b: Look) => a.hat === b.hat && a.top === b.top && a.bag === b.bag;

/** svg 안에 넣는 사람. 발이 (x, y)에 닿음, 키 h */
export function PersonG({ x, y, look, h = 56, step = 0, flip = false }: { x: number; y: number; look: Look; h?: number; step?: number; flip?: boolean }) {
  const s = h / 56;
  const sway = Math.sin(step) * 2;
  return (
    <g transform={`translate(${x} ${y - h}) scale(${flip ? -s : s} ${s})`}>
      <rect x={-8 + sway} y={40} width={7} height={15} rx={2} fill="#4A5FA8" stroke="#1B2559" strokeWidth="1.5" />
      <rect x={1 - sway} y={40} width={7} height={15} rx={2} fill="#4A5FA8" stroke="#1B2559" strokeWidth="1.5" />
      <rect x={-10} y={20} width={20} height={21} rx={4} fill={look.top} stroke="#1B2559" strokeWidth="1.5" />
      <circle cx={0} cy={12} r={8} fill="#F1C9A5" stroke="#1B2559" strokeWidth="1.5" />
      {look.hat && <path d="M-10 10 Q0 -2 10 10 L12 11 L-12 11 Z" fill={look.hat} stroke="#1B2559" strokeWidth="1.5" />}
      {look.bag && <rect x={9} y={26} width={9} height={11} rx={2} fill="#8A5A3C" stroke="#1B2559" strokeWidth="1.5" />}
    </g>
  );
}

export function Person({ look, size = 48 }: { look: Look; size?: number }) {
  return (
    <svg width={size} height={size * 1.4} viewBox="-14 -2 28 58" aria-hidden>
      <PersonG x={0} y={56} look={look} />
    </svg>
  );
}

/** 고깔 콘. 바닥 가운데가 (x, y) */
export function Cone({ x, y, ghost = false }: { x: number; y: number; ghost?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} opacity={ghost ? 0.35 : 1}>
      <ellipse cx={0} cy={0} rx={9} ry={3.5} fill="#1B2559" />
      <path d="M-5 -1 L-2 -20 L2 -20 L5 -1 Z" fill="#FF6B35" stroke="#1B2559" strokeWidth={1.2} />
      <rect x={-3.6} y={-13} width={7.2} height={3} fill="#F4F6FB" />
    </g>
  );
}
