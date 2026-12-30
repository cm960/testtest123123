import { useEffect, useRef, useState, type PointerEvent as PE } from "react";
import { cancelNativeTouchMove } from "../touch";

export type Method = "cover" | "hold" | "tap" | "turn";

/** 정답마다 다른 손동작으로 불을 끈다. progress 0~1, 1이 되면 onDone. */
export function Extinguish({ method, target, onProgress, onDone }: { method: Method; target: string; onProgress: (p: number) => void; onDone: () => void }) {
  if (method === "cover") return <Cover target={target} onProgress={onProgress} onDone={onDone} />;
  if (method === "hold") return <Hold onProgress={onProgress} onDone={onDone} />;
  if (method === "turn") return <Turn onProgress={onProgress} onDone={onDone} />;
  return <Tap onProgress={onProgress} onDone={onDone} />;
}

const box = "relative select-none overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-white shadow-[4px_4px_0_#1B2559]";
const hint = "pointer-events-none absolute inset-x-0 top-2 text-center text-sm font-bold text-[#1B2559]/70";

/** 접힌 담요 그림 */
function Blanket({ size = 72 }: { size?: number }) {
  return (
    <svg width={size} height={size * 0.75} viewBox="0 0 96 72" aria-hidden>
      <rect x="4" y="10" width="88" height="56" rx="10" fill="#E8734A" stroke="#1B2559" strokeWidth="3" />
      <rect x="4" y="24" width="88" height="8" fill="#FFD54A" />
      <rect x="4" y="44" width="88" height="8" fill="#FFD54A" />
      <path d="M4 20 Q48 2 92 20" fill="#F29A75" stroke="#1B2559" strokeWidth="3" />
      <path d="M4 20 Q48 36 92 20" fill="none" stroke="#1B2559" strokeWidth="2" opacity=".5" />
      <path d="M10 66 l-4 4 M30 66 l-4 4 M50 66 l-4 4 M70 66 l-4 4 M88 66 l-4 4" stroke="#1B2559" strokeWidth="2" />
    </svg>
  );
}

/** 빨간 밸브 핸들 그림 */
function ValveWheel({ angle }: { angle: number }) {
  return (
    <svg width="150" height="150" viewBox="0 0 100 100" aria-hidden style={{ transform: `rotate(${angle}deg)` }}>
      <circle cx="50" cy="50" r="42" fill="none" stroke="#1B2559" strokeWidth="14" />
      <circle cx="50" cy="50" r="42" fill="none" stroke="#E0412E" strokeWidth="9" />
      {[0, 60, 120].map((a) => (
        <line key={a} x1="50" y1="8" x2="50" y2="92" stroke="#E0412E" strokeWidth="9" transform={`rotate(${a} 50 50)`} />
      ))}
      {[0, 60, 120].map((a) => (
        <line key={a} x1="50" y1="10" x2="50" y2="90" stroke="#1B2559" strokeWidth="2" opacity=".35" transform={`rotate(${a} 50 50)`} />
      ))}
      <circle cx="50" cy="50" r="12" fill="#FFD54A" stroke="#1B2559" strokeWidth="3" />
      <circle cx="50" cy="14" r="5" fill="#FFD54A" stroke="#1B2559" strokeWidth="2" />
    </svg>
  );
}

/* 담요를 끌어다 냄비 위에 덮기 */
function Cover({ target, onProgress, onDone }: { target: string; onProgress: (p: number) => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const panRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const [drag, setDrag] = useState(false);
  const [covered, setCovered] = useState(false);
  const dragRef = useRef(false);
  const doneRef = useRef(false);

  useEffect(() => {
    if (ref.current) return cancelNativeTouchMove(ref.current, () => dragRef.current);
  }, []);

  const overPan = (x: number, y: number) => {
    const r = panRef.current?.getBoundingClientRect();
    return !!r && x > r.left - 10 && x < r.right + 10 && y > r.top - 10 && y < r.bottom + 10;
  };
  const move = (e: PE) => {
    if (!drag || covered) return;
    const r = ref.current!.getBoundingClientRect();
    setPos({ x: e.clientX - r.left, y: e.clientY - r.top });
    onProgress(overPan(e.clientX, e.clientY) ? 0.7 : 0.15);
  };
  const cover = () => {
    if (doneRef.current) return;
    doneRef.current = true;
    dragRef.current = false;
    setDrag(false);
    setCovered(true);
    onProgress(1);
    window.setTimeout(onDone, 500);
  };
  const cancel = () => {
    if (!drag || doneRef.current) return;
    dragRef.current = false;
    setDrag(false);
    setPos(null);
    onProgress(0);
  };
  const up = (e: PE) => {
    if (!drag) return;
    if (overPan(e.clientX, e.clientY)) cover();
    else cancel();
  };
  return (
    <div ref={ref} className={`${box} h-56 touch-none`} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}>
      <p className={hint}>{covered ? "덮었어요! 공기가 막혔어요" : "담요를 끌어서 🍳 냄비 위에 놓아요"}</p>
      <div ref={panRef} className="absolute top-1/2 right-8 grid size-24 -translate-y-1/2 place-items-center rounded-full border-4 border-dashed border-[#1B2559]/30">
        {covered ? <Blanket size={84} /> : <span className="text-5xl" aria-hidden>{target}</span>}
      </div>
      {!covered && (
        <button
          type="button"
          aria-label="담요로 냄비 덮기"
          onPointerDown={(e) => {
            (e.currentTarget.parentElement as HTMLElement).setPointerCapture?.(e.pointerId);
            dragRef.current = true;
            setDrag(true);
          }}
          onClick={(e) => {
            if (e.detail === 0) cover();
          }}
          className={`absolute grid size-24 place-items-center rounded-2xl transition-transform ${drag ? "scale-110 cursor-grabbing" : "cursor-grab"}`}
          style={pos ? { left: pos.x - 48, top: pos.y - 48 } : { left: 16, top: "50%", translate: "0 -50%" }}
        >
          <Blanket size={88} />
        </button>
      )}
    </div>
  );
}

/* 소화기 손잡이를 꾹 누르고 있기 */
function Hold({ onProgress, onDone }: { onProgress: (p: number) => void; onDone: () => void }) {
  const [down, setDown] = useState(false);
  const [p, setP] = useState(0);
  const pRef = useRef(0);
  const doneRef = useRef(false);
  useEffect(() => {
    const t = window.setInterval(() => {
      const next = Math.max(0, Math.min(1, pRef.current + (down ? 0.045 : -0.02)));
      if (next === pRef.current) return;
      pRef.current = next;
      setP(next);
      onProgress(next);
      if (next >= 1 && !doneRef.current) {
        doneRef.current = true;
        window.clearInterval(t);
        window.setTimeout(onDone, 300);
      }
    }, 100);
    return () => window.clearInterval(t);
  }, [down, onProgress, onDone]);
  return (
    <div className={`${box} h-56 touch-none`}>
      <p className={hint}>{down ? "쉬이이익— 계속 누르고 있어요!" : "🧯 소화기 손잡이를 꾹 누르고 있어요 (놓으면 불이 다시 살아나요)"}</p>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-center gap-6 pb-4">
        <button
          type="button"
          aria-label="소화기 손잡이. 누르고 있기"
          onPointerDown={() => setDown(true)}
          onPointerUp={() => setDown(false)}
          onPointerLeave={() => setDown(false)}
          onPointerCancel={() => setDown(false)}
          onKeyDown={(e) => {
            if (e.key !== " " && e.key !== "Enter") return;
            e.preventDefault();
            setDown(true);
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") setDown(false);
          }}
          onBlur={() => setDown(false)}
          className={`grid size-28 place-items-center rounded-full border-4 border-[#1B2559] bg-[#E0412E] text-6xl shadow-[5px_5px_0_#1B2559] transition-transform ${down ? "translate-y-1 scale-95 shadow-[1px_1px_0_#1B2559]" : ""}`}
        >
          🧯
        </button>
        <div className="relative h-24 w-40">
          {down && (
            <>
              <span className="ff-spray absolute bottom-6 left-0 text-5xl" aria-hidden>💨</span>
              <span className="ff-spray absolute bottom-10 left-10 text-4xl [animation-delay:.15s]" aria-hidden>💨</span>
              <span className="ff-spray absolute bottom-3 left-16 text-4xl [animation-delay:.3s]" aria-hidden>💨</span>
            </>
          )}
          <span className="absolute right-0 bottom-4 text-5xl transition-transform" aria-hidden style={{ transform: `scale(${1.3 - p})`, opacity: p >= 1 ? 0 : 1 }}>
            🔥
          </span>
        </div>
      </div>
    </div>
  );
}

/* 물 뿌리기 연타 */
const TAPS = 6;
function Tap({ onProgress, onDone }: { onProgress: (p: number) => void; onDone: () => void }) {
  const [n, setN] = useState(0);
  const [splash, setSplash] = useState(0);
  const doneRef = useRef(false);
  const tap = () => {
    if (n >= TAPS) return;
    const k = n + 1;
    setN(k);
    setSplash(Date.now());
    onProgress(k / TAPS);
    if (k >= TAPS && !doneRef.current) {
      doneRef.current = true;
      window.setTimeout(onDone, 300);
    }
  };
  return (
    <div className={`${box} h-56`}>
      <p className={hint}>💦 호스 버튼을 {TAPS}번 빠르게 눌러요! ({TAPS - n}번 남음)</p>
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between px-8 pb-4">
        <button
          type="button"
          onClick={tap}
          className="grid size-28 place-items-center rounded-full border-4 border-[#1B2559] bg-[#3A7BFF] text-6xl shadow-[5px_5px_0_#1B2559] transition-transform active:translate-y-1 active:scale-95 active:shadow-[1px_1px_0_#1B2559]"
        >
          💦
        </button>
        <div className="relative h-24 w-40">
          {splash > 0 && (
            <span key={splash} className="ff-jet absolute bottom-6 left-0 text-4xl" aria-hidden>💦💦💦</span>
          )}
          <span className="absolute right-0 bottom-4 text-5xl transition-transform" aria-hidden style={{ transform: `scale(${1.3 - n / TAPS})`, opacity: n >= TAPS ? 0 : 1 }}>
            🔥
          </span>
        </div>
      </div>
    </div>
  );
}

/* 밸브 핸들을 손가락으로 한 바퀴 돌려 잠그기 */
const TURN_DEG = 360;
function Turn({ onProgress, onDone }: { onProgress: (p: number) => void; onDone: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const [total, setTotal] = useState(0);
  const lastRef = useRef<number | null>(null);
  const doneRef = useRef(false);
  useEffect(() => {
    if (ref.current) return cancelNativeTouchMove(ref.current, () => lastRef.current !== null);
  }, []);
  const angleAt = (e: PE) => {
    const r = ref.current!.getBoundingClientRect();
    return (Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2)) * 180) / Math.PI;
  };
  const down = (e: PE) => {
    if (doneRef.current) return;
    ref.current!.setPointerCapture?.(e.pointerId);
    lastRef.current = angleAt(e);
  };
  const move = (e: PE) => {
    if (lastRef.current === null || doneRef.current) return;
    const a = angleAt(e);
    let d = a - lastRef.current;
    if (d > 180) d -= 360;
    if (d < -180) d += 360;
    lastRef.current = a;
    const next = Math.max(0, Math.min(TURN_DEG, total + d));
    setTotal(next);
    onProgress(next / TURN_DEG);
    if (next >= TURN_DEG && !doneRef.current) {
      doneRef.current = true;
      window.setTimeout(onDone, 300);
    }
  };
  const up = () => (lastRef.current = null);
  const pct = Math.round((total / TURN_DEG) * 100);
  return (
    <div className={`${box} h-64 touch-none`}>
      <p className={hint}>🔧 핸들을 잡고 시계 방향으로 한 바퀴 돌려 가스 밸브를 잠가요</p>
      <div className="absolute inset-x-0 top-10 bottom-0 flex items-center justify-center gap-6 px-6">
        <div
          ref={ref}
          role="slider"
          aria-label="가스 밸브 핸들. 시계 방향으로 한 바퀴 돌리기"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key !== "ArrowRight" && e.key !== "ArrowUp") return;
            e.preventDefault();
            const next = Math.min(TURN_DEG, total + 45);
            setTotal(next);
            onProgress(next / TURN_DEG);
            if (next >= TURN_DEG && !doneRef.current) {
              doneRef.current = true;
              window.setTimeout(onDone, 300);
            }
          }}
          onPointerDown={down}
          onPointerMove={move}
          onPointerUp={up}
          onPointerCancel={up}
          className={`grid shrink-0 place-items-center rounded-full ${lastRef.current !== null ? "cursor-grabbing" : "cursor-grab"} focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-[#3A7BFF]`}
        >
          <ValveWheel angle={total} />
        </div>
        <div className="flex flex-col items-center gap-1">
          <span className="text-5xl transition-transform" aria-hidden style={{ transform: `scale(${1.3 - total / TURN_DEG})`, opacity: total >= TURN_DEG ? 0 : 1 }}>
            🔥
          </span>
          <span className="font-display text-2xl tabular-nums">{total >= TURN_DEG ? "잠김 🔒" : `${pct}%`}</span>
        </div>
      </div>
    </div>
  );
}
