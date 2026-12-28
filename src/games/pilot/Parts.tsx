import { useEffect, useRef, type ReactNode, type RefObject } from "react";
import { pick } from "../types";

/** wind: 옆바람 세기, gust: 위아래로 흔드는 바람, gap: 비구름 사이 틈의 절반, sky: 하늘 위·아래 색 */
export type Day = { emoji: string; name: string; wind: number; gust: number; gap: number; hp: number; rain?: boolean; sky: [string, string] };
const days: Day[] = [
  { emoji: "☀️", name: "맑은 날", wind: 0.35, gust: 0.4, gap: 19, hp: 2, sky: ["#4AA8EE", "#CDEBFF"] },
  { emoji: "🌬️", name: "옆바람 부는 날", wind: 0.75, gust: 0.45, gap: 18, hp: 4, sky: ["#5C9FD6", "#DCEAF2"] },
  { emoji: "🌧️", name: "비 오는 날", wind: 0.5, gust: 0.5, gap: 16, hp: 4, rain: true, sky: ["#6A7D96", "#BCC8D4"] },
  { emoji: "🌅", name: "해 뜰 무렵", wind: 0.4, gust: 0.4, gap: 18, hp: 6, sky: ["#5B6FB8", "#FFC59A"] },
  { emoji: "☁️", name: "구름 낀 날", wind: 0.45, gust: 0.6, gap: 17, hp: 3, sky: ["#8FA3B8", "#DDE5EC"] },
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
      <span className="rounded-full border-2 border-[#1B2559] bg-[#DDF3FC] px-3 py-0.5 text-sm font-semibold">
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
    <div ref={box} className="flex scroll-mt-28 flex-col gap-3">
      {children}
    </div>
  );
}

/** 시작 전 조작 안내 한 줄 */
export function How({ rows }: { rows: [ReactNode, string, string][] }) {
  return (
    <div className="grid gap-3 rounded-3xl border-2 border-[#1B2559] bg-white p-4 shadow-[4px_4px_0_#1B2559] sm:p-5">
      {rows.map(([icon, name, text]) => (
        <div key={name} className="flex items-center gap-3">
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl border-2 border-[#1B2559] bg-[#DDF3FC] text-2xl font-bold" aria-hidden>
            {icon}
          </span>
          <p className="leading-relaxed">
            <b className="block">{name}</b>
            {text}
          </p>
        </div>
      ))}
    </div>
  );
}

/** 조종간 입력. x: 왼쪽 -1 ~ 오른쪽 1, y: 아래 -1 ~ 위 1 */
export type Input = { x: number; y: number };

/** 화살표 키로도 조종한다 */
export function useArrows(on: boolean, input: Input) {
  useEffect(() => {
    if (!on) return;
    const held = new Set<string>();
    const axis = (e: KeyboardEvent) => (/^Arrow(Left|Right)$/.test(e.key) ? "x" : /^Arrow(Up|Down)$/.test(e.key) ? "y" : null);
    const move = (e: KeyboardEvent, down: boolean) => {
      const a = axis(e);
      if (!a) return;
      e.preventDefault();
      if (down) held.add(e.key);
      else held.delete(e.key);
      if (a === "x") input.x = Number(held.has("ArrowRight")) - Number(held.has("ArrowLeft"));
      else input.y = Number(held.has("ArrowUp")) - Number(held.has("ArrowDown"));
    };
    const dn = (e: KeyboardEvent) => move(e, true);
    const up = (e: KeyboardEvent) => move(e, false);
    const clear = () => {
      held.clear();
      input.x = input.y = 0;
    };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
      clear();
    };
  }, [on, input]);
}

/** 누르고 있는 동안 켜지는 버튼 */
export function Hold({ label, onHold, className = "", children }: { label: string; onHold: (on: boolean) => void; className?: string; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        onHold(true);
      }}
      onPointerUp={() => onHold(false)}
      onPointerCancel={() => onHold(false)}
      onLostPointerCapture={() => onHold(false)}
      onKeyDown={(e) => {
        if (e.key === " " || e.key === "Enter") {
          e.preventDefault();
          onHold(true);
        }
      }}
      onKeyUp={(e) => (e.key === " " || e.key === "Enter") && onHold(false)}
      onBlur={() => onHold(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`touch-none select-none rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-3 font-bold shadow-[3px_3px_0_#1B2559] active:translate-y-0.5 active:bg-[#FFC93C] active:shadow-[1px_1px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${className}`}
    >
      {children}
    </button>
  );
}

/** 왼쪽·오른쪽으로 미는 두 버튼 */
export function Sides({ input, children }: { input: Input; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[1fr_1.7fr_1fr] gap-3">
      <Hold label="왼쪽으로" className="text-2xl" onHold={(on) => (input.x = on ? -1 : 0)}>◀</Hold>
      {children}
      <Hold label="오른쪽으로" className="text-2xl" onHold={(on) => (input.x = on ? 1 : 0)}>▶</Hold>
    </div>
  );
}

/** 화면 크기와 상관없이 w×h 칸 위에 그린다 */
export function paint(cv: HTMLCanvasElement | null, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  if (!cv) return;
  const px = Math.min(2, window.devicePixelRatio || 1);
  const pw = Math.round(cv.clientWidth * px);
  const ph = Math.round((pw * h) / w);
  if (cv.width !== pw || cv.height !== ph) {
    cv.width = pw;
    cv.height = ph;
  }
  const c = cv.getContext("2d")!;
  c.setTransform(pw / w, 0, 0, pw / w, 0, 0);
  c.lineJoin = c.lineCap = "round";
  draw(c);
}

export function Screen({ ref, w, h, label, className = "" }: { ref: RefObject<HTMLCanvasElement | null>; w: number; h: number; label: string; className?: string }) {
  return (
    <canvas ref={ref} role="img" aria-label={label} className={`block w-full rounded-3xl border-2 border-[#1B2559] ${className}`} style={{ aspectRatio: `${w} / ${h}` }} />
  );
}

export function poly(c: CanvasRenderingContext2D, pts: [number, number][], fill: string) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}

/** 하늘과 들판. hor: 지평선 높이 */
export function land(c: CanvasRenderingContext2D, w: number, h: number, hor: number, day: Day, t: number) {
  const g = c.createLinearGradient(0, hor - 150, 0, hor);
  g.addColorStop(0, day.sky[0]);
  g.addColorStop(1, day.sky[1]);
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.fillStyle = "#7FA38C";
  c.beginPath();
  c.moveTo(0, hor);
  for (let x = 0; x <= w; x += 10) c.lineTo(x, hor - 7 - 5 * Math.sin(x / 31) - 4 * Math.sin(x / 13 + 2));
  c.lineTo(w, hor);
  c.fill();
  c.fillStyle = "#79B56B";
  c.fillRect(0, hor, w, Math.max(0, h - hor));
  if (day.rain) {
    c.strokeStyle = "rgba(255,255,255,.45)";
    c.lineWidth = 1.2;
    c.beginPath();
    for (let i = 0; i < 34; i++) {
      const x = (i * 73.7) % w;
      const y = (i * 41.3 + t * 420) % h;
      c.moveTo(x, y);
      c.lineTo(x - 2, y + 12);
    }
    c.stroke();
  }
}

/** 조종실 창틀 */
export function cockpit(c: CanvasRenderingContext2D, w: number, h: number) {
  poly(c, [[0, 0], [26, 0], [0, 74]], "#2B3557");
  poly(c, [[w, 0], [w - 26, 0], [w, 74]], "#2B3557");
  c.fillStyle = "#2B3557";
  c.beginPath();
  c.moveTo(0, h);
  c.lineTo(0, h - 20);
  c.quadraticCurveTo(w / 2, h - 36, w, h - 20);
  c.lineTo(w, h);
  c.fill();
}
