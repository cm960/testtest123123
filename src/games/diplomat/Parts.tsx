import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { pick } from "../types";

/** rush: 창구 손님이 기다리는 시간 배율, flood: 물이 번지는 빠르기(작을수록 빠름), hp: 더 드는 체력 */
export type Day = { emoji: string; name: string; rush: number; flood: number; hp: number };
const days: Day[] = [
  { emoji: "🧳", name: "여행객이 몰리는 철", rush: 0.82, flood: 3.4, hp: 4 },
  { emoji: "🌧️", name: "비가 잦은 철", rush: 1, flood: 2.7, hp: 3 },
  { emoji: "😴", name: "시차 적응 중", rush: 0.95, flood: 3.4, hp: 7 },
  { emoji: "📦", name: "이사 온 지 일주일", rush: 0.95, flood: 3.1, hp: 5 },
  { emoji: "🏛️", name: "평소 같은 날", rush: 1, flood: 3.4, hp: 2 },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#F5E6FA] px-3 py-0.5 text-sm font-semibold">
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
    if (window.innerWidth < 640 || window.innerHeight < 900) box.current?.scrollIntoView({ block: "start" });
  }, []);
  return (
    <div ref={box} className="mx-auto flex w-full max-w-xl scroll-mt-28 flex-col gap-3">
      {children}
    </div>
  );
}

/** 끌어다 놓기와 눌러서 고르기를 함께 받는다. 놓을 곳에는 data-drop을 붙인다. */
export function useCarry(onDrop: (item: string, place: string) => void) {
  const [held, setHeld] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ id: string; x: number; y: number } | null>(null);
  const from = useRef({ x: 0, y: 0, moved: false });
  const grab = (id: string) => ({
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.currentTarget.setPointerCapture(e.pointerId);
      from.current = { x: e.clientX, y: e.clientY, moved: false };
    },
    onPointerMove: (e: React.PointerEvent<HTMLElement>) => {
      if (!e.currentTarget.hasPointerCapture(e.pointerId)) return;
      const f = from.current;
      if (!f.moved && Math.hypot(e.clientX - f.x, e.clientY - f.y) < 8) return;
      f.moved = true;
      setDrag({ id, x: e.clientX, y: e.clientY });
    },
    onPointerUp: (e: React.PointerEvent<HTMLElement>) => {
      if (!from.current.moved) return;
      setDrag(null);
      setHeld(null);
      const spot = document.elementsFromPoint(e.clientX, e.clientY).find((el) => el instanceof HTMLElement && el.dataset.drop) as HTMLElement | undefined;
      if (spot) onDrop(id, spot.dataset.drop!);
    },
    onPointerCancel: () => setDrag(null),
    onClick: () => {
      if (from.current.moved) {
        from.current.moved = false;
        return;
      }
      setHeld((h) => (h === id ? null : id));
    },
  });
  const put = (place: string) => {
    if (!held) return;
    onDrop(held, place);
    setHeld(null);
  };
  return { held, drag, grab, put };
}

/** 끌고 있는 물건이 손끝을 따라온다 */
export function Ghost({ at, children }: { at: { x: number; y: number } | null; children: ReactNode }) {
  if (!at) return null;
  // 단계 화면의 등장 효과(transform)가 남아 있으면 fixed가 그 상자 기준이 되므로 body에 직접 그린다.
  return createPortal(
    <div className="pointer-events-none fixed z-50 -translate-1/2" style={{ left: at.x, top: at.y }}>
      {children}
    </div>,
    document.body,
  );
}

const N = "#1B2559";
export type Look = { skin: string; hair: string; top: string; cut: 0 | 1 | 2 | 3; glasses?: boolean };
export type Mood = "calm" | "happy" | "sad" | "mad";
const skins = ["#FFE0C2", "#F6CDA8", "#D9A074", "#A56E48"];
const hairs = ["#2C2430", "#5B3A29", "#8A5A2B", "#A9A9B5"];
const tops = ["#3A7BFF", "#E8705A", "#2BB673", "#D79BEA", "#FFC93C", "#5A6486"];
export const someone = (): Look => ({ skin: pick(skins), hair: pick(hairs), top: pick(tops), cut: pick([0, 1, 2, 3] as const), glasses: Math.random() < 0.3 });

/** 상반신 그림. 100×110 칸, 얼굴 가운데는 (50, 46) */
export function Bust({ look, mood = "calm" }: { look: Look; mood?: Mood }) {
  const { skin, hair, top, cut } = look;
  return (
    <g stroke={N} strokeWidth={2.4} strokeLinejoin="round" strokeLinecap="round">
      {cut === 1 && <path d="M22 44 Q20 12 50 12 Q80 12 78 44 L82 84 H18 Z" fill={hair} />}
      {cut === 3 && <circle cx={50} cy={11} r={9} fill={hair} />}
      <path d="M8 112 Q8 84 38 80 H62 Q92 84 92 112 Z" fill={top} />
      <path d="M42 66 V80 L50 90 L58 80 V66 Z" fill={skin} />
      <circle cx={26} cy={48} r={5} fill={skin} />
      <circle cx={74} cy={48} r={5} fill={skin} />
      <path d="M27 42 Q27 20 50 20 Q73 20 73 42 V50 Q71 72 50 73 Q29 72 27 50 Z" fill={skin} />
      {cut === 0 && <path d="M25 42 Q22 14 50 14 Q78 14 75 42 Q70 30 58 28 Q40 32 32 28 Q27 32 25 42 Z" fill={hair} />}
      {cut === 1 && <path d="M25 46 Q24 16 50 16 Q76 16 75 46 Q66 38 62 28 Q48 40 25 46 Z" fill={hair} />}
      {cut === 2 && <path d="M26 40 Q22 22 32 20 Q34 10 46 14 Q56 6 64 15 Q76 14 74 26 Q79 32 74 40 Q70 28 50 28 Q32 28 26 40 Z" fill={hair} />}
      {cut === 3 && <path d="M25 42 Q23 16 50 16 Q77 16 75 42 Q68 27 50 26 Q32 27 25 42 Z" fill={hair} />}
      <circle cx={41} cy={47} r={2.6} fill={N} stroke="none" />
      <circle cx={59} cy={47} r={2.6} fill={N} stroke="none" />
      {look.glasses && <path d="M34 47 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M52 47 a7 7 0 1 0 14 0 a7 7 0 1 0 -14 0 M48 46 h4" fill="none" strokeWidth={1.8} />}
      {mood === "sad" && <path d="M36 40 L44 37 M64 40 L56 37" fill="none" strokeWidth={2} />}
      {mood === "mad" && <path d="M36 36 L45 40 M64 36 L55 40" fill="none" strokeWidth={2.4} />}
      <path d={{ calm: "M44 61 H56", happy: "M42 58 Q50 67 58 58", sad: "M43 63 Q50 57 57 63", mad: "M43 63 Q50 58 57 63" }[mood]} fill="none" />
    </g>
  );
}

export function Face({ look, mood, className = "" }: { look: Look; mood?: Mood; className?: string }) {
  return (
    <svg viewBox="0 0 100 110" className={className} aria-hidden>
      <Bust look={look} mood={mood} />
    </svg>
  );
}
