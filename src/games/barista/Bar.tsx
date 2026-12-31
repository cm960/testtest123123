import { useEffect, useRef, useState, type ReactNode } from "react";
import { Btn, Panel } from "../ui";
import type { Base, Build, Syrup, Ticket } from "./Rush";

/** 직접 만드는 품질: 샷 타이밍, 채운 양, 넘침 */
type FillQuality = "low" | "target" | "high";
export type Quality = { badShots: number; fill: FillQuality; spilled: boolean };
type PourInput = number | " " | "Enter";

const SHOT_PERIOD = 1400; // 커서가 한 번 왕복하는 시간(ms)
const ZONE: [number, number] = [38, 62]; // 초록 구간(%)
const FILL_BAND: [number, number] = [70, 90]; // 알맞게 채운 높이(%)
const POUR_MS = 2200; // 꾹 눌러 0→100% 차는 시간

const baseColor: Record<Base, string> = { water: "#BFE3FF", milk: "#FFF8EC", soy: "#F1E3C8" };
const syrupColor: Record<Syrup, string> = { none: "transparent", vanilla: "#F4D27A", choco: "#5B3418", caramel: "#D98B2B" };

function fillQuality(amount: number): FillQuality {
  if (amount < FILL_BAND[0]) return "low";
  if (amount > FILL_BAND[1]) return "high";
  return "target";
}

function isPourKey(key: string): key is " " | "Enter" {
  return key === " " || key === "Enter";
}

function cursorAt(t0: number) {
  const k = ((Date.now() - t0) % SHOT_PERIOD) / SHOT_PERIOD; // 0..1
  return k < 0.5 ? k * 200 : (1 - k) * 200; // 0→100→0 왕복
}

export default function Bar({ ticket, onServe, onDirty, onDiscard }: { ticket: Ticket; onServe: (b: Build, q: Quality) => void; onDirty: (dirty: boolean) => void; onDiscard: () => void }) {
  const [temp, setTemp] = useState<"hot" | "ice" | null>(null);
  const [decaf, setDecaf] = useState<boolean | null>(null);
  const [shots, setShots] = useState<boolean[]>([]); // true=좋은 샷
  const [base, setBase] = useState<Base | null>(null);
  const [liquid, setLiquid] = useState<Base | null>(null); // 붓기 전에 고른 것
  const [armed, setArmed] = useState(false); // 샷 커서가 움직이는 중
  const [isPouring, setIsPouring] = useState(false);
  const [fill, setFill] = useState(0);
  const [syrup, setSyrup] = useState<Syrup>("none");
  const [pumps, setPumps] = useState(0);
  const [cursor, setCursor] = useState(0);
  const [flash, setFlash] = useState<{ ok: boolean; text: string } | null>(null);
  const t0 = useRef(Date.now());
  const pouring = useRef<{ input: PourInput; frame: number } | null>(null);
  const fillRef = useRef(0);

  const chooseBean = temp !== null && decaf === null;
  const shotActive = temp !== null && decaf !== null && shots.length < 2 && base === null;
  const spilled = fill >= 100;
  const pourActive = shots.length > 0 && !spilled;
  const canServe = temp !== null && decaf !== null && shots.length > 0 && base !== null && fill > 0;

  // 만들기 시작한 컵은 버리기 전까지 다른 주문을 못 받는다
  useEffect(() => {
    onDirty(temp !== null);
    return () => onDirty(false);
  }, [temp]);

  // 샷 커서: 샷 버튼을 누른 뒤에만 움직인다
  useEffect(() => {
    if (!shotActive || !armed) return;
    let raf = 0;
    const tick = () => {
      setCursor(cursorAt(t0.current));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shotActive, armed]);

  const pullShot = () => {
    if (!shotActive) return;
    if (!armed) {
      t0.current = Date.now();
      setCursor(0);
      setArmed(true);
      return;
    }
    setArmed(false);
    const c = cursorAt(t0.current);
    setCursor(c);
    const ok = c >= ZONE[0] && c <= ZONE[1];
    setShots((s) => [...s, ok]);
    setFlash({ ok, text: ok ? "좋은 샷" : c < ZONE[0] ? "덜 뽑혔어요 (신맛)" : "너무 뽑혔어요 (쓴맛)" });
  };

  const startPour = (b: Base, input: PourInput) => {
    if (!pourActive || pouring.current || fillRef.current >= 100) return;
    if (base !== null && base !== b) return; // 처음 고른 것으로 고정
    setBase(b);
    setArmed(false);
    setIsPouring(true);
    const from = fillRef.current;
    const start = Date.now();
    const loop = () => {
      const v = Math.min(100, from + ((Date.now() - start) / POUR_MS) * 100);
      fillRef.current = v;
      setFill(v);
      if (v >= 100) {
        pouring.current = null;
        setIsPouring(false);
        setFlash({ ok: false, text: "음료가 넘쳤어요" });
        return;
      }
      pouring.current = { input, frame: requestAnimationFrame(loop) };
    };
    pouring.current = { input, frame: requestAnimationFrame(loop) };
  };
  const stopPour = (input: PourInput) => {
    if (pouring.current?.input !== input) return;
    cancelAnimationFrame(pouring.current.frame);
    pouring.current = null;
    setIsPouring(false);
    if (fillRef.current > 0) {
      const quality = fillQuality(fillRef.current);
      setFlash({ ok: quality === "target", text: quality === "target" ? "딱 맞게 채웠어요" : quality === "low" ? "조금 모자라요" : "조금 많아요" });
    }
  };
  useEffect(() => () => {
    if (pouring.current) cancelAnimationFrame(pouring.current.frame);
  }, []);

  const pump = (s: Syrup) => {
    if (syrup !== "none" && syrup !== s) return;
    setSyrup(s);
    setPumps((p) => p + 1);
  };

  const serve = () => {
    const count = shots.length;
    if (temp === null || decaf === null || base === null || !fillRef.current || (count !== 1 && count !== 2)) return;
    onServe(
      { temp, decaf, shots: count, base, syrup, pumps },
      { badShots: shots.filter((x) => !x).length, fill: fillQuality(fillRef.current), spilled: fillRef.current >= 100 },
    );
  };

  const espresso = Math.min(30, shots.length * 15);
  const lock = (on: boolean) => (on ? "" : "opacity-50");
  const top = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    if (window.innerWidth < 640) top.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  return (
    <Panel>
      <p ref={top} className="scroll-mt-3 font-bold">
        만드는 중: {ticket.temp === "ice" ? "아이스" : "따뜻한"} {ticket.drink}
        {ticket.ask.length > 0 && <span className="font-normal text-[#1B2559]/70"> · {ticket.ask.join(" · ")}</span>}
      </p>

      <div className="mt-3 flex flex-col gap-4 sm:flex-row">
        {/* 컵 */}
        <div className="flex shrink-0 flex-col items-center self-center sm:self-start">
          <div className={`relative h-40 w-28 overflow-hidden border-2 border-[#1B2559] bg-white ${temp === "ice" ? "rounded-b-xl rounded-t-md" : "rounded-b-3xl rounded-t-md"}`} aria-hidden>
            <div className="absolute inset-x-0 border-t-2 border-dashed border-[#3A7BFF]/70" style={{ bottom: `${FILL_BAND[1]}%` }} />
            <div className="absolute inset-x-0 border-t-2 border-dashed border-[#3A7BFF]/70" style={{ bottom: `${FILL_BAND[0]}%` }} />
            <div className="absolute inset-x-0 bottom-0 transition-[height] duration-100" style={{ height: `${Math.max(espresso, fill)}%`, background: base ? baseColor[base] : "transparent" }} />
            <div className="absolute inset-x-0 bottom-0" style={{ height: `${espresso}%`, background: "#6B3E26", opacity: base ? 0.55 : 1 }} />
            {temp === "ice" && (
              <div className="absolute inset-x-2 bottom-2 flex flex-wrap gap-1">
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className="size-4 rounded border border-[#3A7BFF]/50 bg-[#E6F3FF]" />
                ))}
              </div>
            )}
            {pumps > 0 && (
              <div className="absolute inset-x-0 top-1 flex justify-center gap-1">
                {Array.from({ length: Math.min(pumps, 5) }).map((_, i) => (
                  <span key={i} className="size-2.5 rounded-full" style={{ background: syrupColor[syrup] }} />
                ))}
              </div>
            )}
            {spilled && <div className="absolute inset-x-0 top-0 h-3 bg-[#E0412E]/60" />}
          </div>
          <p className={`mt-1 font-display text-xl tabular-nums ${fill >= FILL_BAND[0] && fill <= FILL_BAND[1] ? "text-[#1E8E55]" : fill > FILL_BAND[1] ? "text-[#E0412E]" : ""}`}>{Math.round(fill)}%</p>
          <p className="text-xs text-[#1B2559]/60">알맞은 양 {FILL_BAND[0]}~{FILL_BAND[1]}%</p>
          {flash && !isPouring && (
            <p key={flash.text + shots.length} className={`slide-in mt-1 rounded-full px-3 py-0.5 text-center text-xs font-bold text-white ${flash.ok ? "bg-[#1E8E55]" : "bg-[#E0412E]"}`}>
              {flash.text}
            </p>
          )}
        </div>

        {/* 작업대 */}
        <div className="grid flex-1 gap-3">
          <Station n={1} label="컵" done={temp !== null} className={lock(temp === null)}>
            <Btn tone={temp === "hot" ? "on" : "plain"} disabled={temp !== null} onClick={() => setTemp("hot")} className="px-3 py-2 text-sm">
              ☕ 뜨거운 컵
            </Btn>
            <Btn tone={temp === "ice" ? "on" : "plain"} disabled={temp !== null} onClick={() => setTemp("ice")} className="px-3 py-2 text-sm">
              🧊 얼음 컵
            </Btn>
          </Station>

          <Station n={2} label="원두" done={decaf !== null} className={lock(chooseBean)}>
            <Btn tone={decaf === false ? "on" : "plain"} disabled={!chooseBean} onClick={() => setDecaf(false)} className="px-3 py-2 text-sm">
              기본 원두
            </Btn>
            <Btn tone={decaf === true ? "on" : "plain"} disabled={!chooseBean} onClick={() => setDecaf(true)} className="px-3 py-2 text-sm">
              디카페인 원두
            </Btn>
          </Station>

          <Station n={3} label={`에스프레소 샷 (${shots.length}샷) · 커서가 초록에 올 때 멈추기`} done={shots.length > 0} className={lock(shotActive)}>
            <div className="w-full">
              <div className="relative h-5 w-full overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
                <div className="absolute inset-y-0 bg-[#1E8E55]/80" style={{ left: `${ZONE[0]}%`, width: `${ZONE[1] - ZONE[0]}%` }} />
                <div className="absolute inset-y-0 w-1.5 -translate-x-1/2 rounded bg-[#1B2559]" style={{ left: `${cursor}%` }} />
              </div>
              <div className="mt-2 flex items-center gap-2">
                <Btn tone="primary" disabled={!shotActive} onClick={pullShot} className="px-4 py-2 text-sm">
                  {armed ? "지금 멈추기" : shots.length ? "샷 추가하기" : "샷 내리기"}
                </Btn>
                {shots.map((ok, i) => (
                  <span key={i} className={`rounded-full px-2 py-0.5 text-xs font-bold text-white ${ok ? "bg-[#1E8E55]" : "bg-[#E0412E]"}`}>
                    {i + 1}샷 {ok ? "✓" : "✗"}
                  </span>
                ))}
              </div>
            </div>
          </Station>

          <Station n={4} label="채우기 · 고른 뒤 붓기를 길게 누르기" done={fill > 0} className={lock(pourActive)}>
            {(["water", "milk", "soy"] as Base[]).map((bb) => (
              <Btn key={bb} tone={(base ?? liquid) === bb ? "on" : "plain"} disabled={!pourActive || base !== null} onClick={() => setLiquid(bb)} className="px-3 py-2 text-sm">
                {bb === "water" ? "💧 물" : bb === "milk" ? "🥛 우유" : "🫘 두유"}
              </Btn>
            ))}
            <button
              type="button"
              data-act="pour"
              disabled={!pourActive || !(base ?? liquid)}
              onPointerDown={(e) => {
                const bb = base ?? liquid;
                if (e.button !== 0 || !bb) return;
                e.currentTarget.setPointerCapture(e.pointerId);
                startPour(bb, e.pointerId);
              }}
              onPointerUp={(e) => stopPour(e.pointerId)}
              onPointerCancel={(e) => stopPour(e.pointerId)}
              onLostPointerCapture={(e) => stopPour(e.pointerId)}
              onKeyDown={(e) => {
                const bb = base ?? liquid;
                if (!isPourKey(e.key) || !bb) return;
                e.preventDefault();
                if (!e.repeat) startPour(bb, e.key);
              }}
              onKeyUp={(e) => {
                if (!isPourKey(e.key)) return;
                e.preventDefault();
                stopPour(e.key);
              }}
              onBlur={() => {
                const input = pouring.current?.input;
                if (typeof input === "string") stopPour(input);
              }}
              onContextMenu={(e) => e.preventDefault()}
              className="w-full select-none rounded-2xl border-2 border-[#1B2559] bg-[#3A7BFF] px-3 py-2.5 text-sm font-bold text-white shadow-[2px_2px_0_#1B2559] active:translate-y-0.5 active:shadow-none disabled:bg-white disabled:text-[#1B2559]/40"
              style={{ touchAction: "none" }}
            >
              붓기
            </button>
          </Station>

          <Station n={5} label={`시럽·소스 펌프 (${pumps}번)`} done={pumps > 0} className={lock(fill > 0 || spilled)}>
            {(["vanilla", "choco", "caramel"] as Syrup[]).map((s) => (
              <Btn key={s} tone={syrup === s ? "on" : "plain"} disabled={fill <= 0 || (syrup !== "none" && syrup !== s)} onClick={() => pump(s)} className="px-3 py-2 text-sm">
                {s === "vanilla" ? "바닐라" : s === "choco" ? "초코" : "카라멜"} 펌프
              </Btn>
            ))}
          </Station>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[auto_1fr] gap-2">
        <Btn tone="plain" data-act="discard" onClick={onDiscard} disabled={temp === null}>
          버리기
        </Btn>
        <Btn tone="primary" onClick={serve} disabled={!canServe}>
          손님께 내보내기
        </Btn>
      </div>
    </Panel>
  );
}

function Station({ n, label, done, className, children }: { n: number; label: string; done: boolean; className: string; children: ReactNode }) {
  return (
    <div className={`rounded-2xl border-2 border-dashed border-[#1B2559]/30 p-2.5 transition-opacity ${className}`}>
      <p className="mb-1.5 flex items-center gap-2 text-sm font-semibold">
        <span className={`grid size-5 place-items-center rounded-full text-xs text-white ${done ? "bg-[#1E8E55]" : "bg-[#1B2559]"}`}>{done ? "✓" : n}</span>
        {label}
      </p>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}
