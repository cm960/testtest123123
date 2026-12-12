import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { createPortal } from "react-dom";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, dayOf } from "./data";
import { Guide } from "./Guide";

type Tag = "fragile" | "heavy" | "fresh";
type Box = { id: number; town: string; num: number; tag?: Tag; mine: boolean };

const COLS = 4;
const ROWS = 3;

const GAP = 1330;
const CROSS = 4170;
const W = 92;
const TAG: Record<Tag, string> = { fragile: "🍷 깨짐주의", heavy: "🏋️ 무거움(20kg)", fresh: "🥬 신선식품" };

function makeBoxes(MINE: string[], OTHER: string[], COUNT: number): Box[] {
  const mineTags: (Tag | undefined)[] = ["heavy", "fragile", "fresh", "heavy", "fragile", undefined, undefined];
  if (COUNT > 16) mineTags.push("fragile", undefined, "heavy");
  const mine = mineTags.map((tag, i) => ({ town: MINE[i % 2], tag, mine: true }));
  const other = Array.from({ length: COUNT - mine.length }, () => ({
    town: pick(OTHER),
    tag: pick<Tag | undefined>([undefined, undefined, "heavy", "fragile", "fresh"]),
    mine: false,
  }));
  return shuffle([...mine, ...other]).map((b, i) => ({ ...b, id: i, num: 1 + Math.floor(Math.random() * 40) }));
}

function BoxFace({ b, small }: { b: Box; small?: boolean }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className={`font-bold ${small ? "text-sm" : ""}`}>{b.town}</span>
      <span className="text-xs">{b.num}번지</span>
      {b.tag && <span className="mt-0.5 text-[11px] font-semibold">{TAG[b.tag]}</span>}
    </span>
  );
}

export default function Sort({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const COUNT = day.boxCount;
  const END = (COUNT - 1) * GAP + CROSS + 300;
  const zoneLabel = `${day.zone[0]} · ${day.zone[1]}`;
  const boxes = useMemo(() => makeBoxes(day.zone, day.others, COUNT), [day, COUNT]);
  const [part, setPart] = useState<"ready" | "belt" | "beltDone" | "load" | "break" | "end">("ready");
  const [t, setT] = useState(0);
  const [grabbed, setGrabbed] = useState<number[]>([]);
  const [rejected, setRejected] = useState<number[]>([]);
  const [missed, setMissed] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null);
  const grabbedRef = useRef<Set<number>>(new Set());
  const resolved = useRef<Set<number>>(new Set());
  const wrongRef = useRef(0);
  const missRef = useRef(0);
  const changeRef = useRef(change);
  changeRef.current = change;
  const noteRef = useRef(note);
  noteRef.current = note;

  // 적재(쌓기)
  const [cargo, setCargo] = useState<number[][]>(() => Array.from({ length: COLS }, () => []));
  const [held, setHeld] = useState<{ id: number; x: number; y: number; over: number | null } | null>(null);
  const heldRef = useRef<number | null>(null);
  const [loadMsg, setLoadMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [broken, setBroken] = useState<number[]>([]);
  const loadBad = useRef({ heavyUp: 0, fragileDown: 0 });

  useEffect(() => {
    if (part !== "belt") return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const e = performance.now() - start;
      setT(e);
      for (const b of boxes) {
        if (resolved.current.has(b.id)) continue;
        if (e > b.id * GAP + CROSS) {
          resolved.current.add(b.id);
          if (b.mine && !grabbedRef.current.has(b.id)) {
            missRef.current++;
            setMissed(missRef.current);
            changeRef.current({ perf: -3 });
            setLast({ ok: false, text: `${b.town} ${b.num}번지 상자를 놓쳤어요. 다른 기사님이 대신 찾아 줘야 했어요.` });
          }
        }
      }
      if (e >= END) {
        if (missRef.current) noteRef.current("bad", `내 구역 상자 ${missRef.current}개를 놓쳐서 다른 기사님이 대신 찾아 줘야 했어요.`);
        if (wrongRef.current) noteRef.current("bad", `다른 구역 상자를 ${wrongRef.current}번 잘못 집었어요.`);
        if (!missRef.current && !wrongRef.current) noteRef.current("good", "새벽 분류 때 내 구역 상자만 하나도 빠짐없이 골라냈어요.");
        setPart("beltDone");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [part, boxes, END]);

  const grab = (b: Box) => {
    if (grabbedRef.current.has(b.id) || rejected.includes(b.id)) return;
    if (b.mine) {
      grabbedRef.current.add(b.id);
      setGrabbed((g) => [...g, b.id]);
      setLast({ ok: true, text: `${b.town} ${b.num}번지, 내 구역 상자예요!` });
    } else {
      wrongRef.current++;
      change({ stress: 3 });
      setRejected((r) => [...r, b.id]);
      setLast({ ok: false, text: `${b.town}은 내 구역이 아니에요. 상자를 다시 벨트에 올려놓았어요.` });
    }
  };

  const toLoad = grabbed.map((id) => boxes[id]);
  const inCargo = new Set(cargo.flat());
  const pile = toLoad.filter((b) => !inCargo.has(b.id));

  const colAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-col]") as HTMLElement | null;
    return el ? Number(el.dataset.col) : null;
  };
  const down = (e: RPointerEvent<HTMLElement>, id: number) => {
    if (heldRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    heldRef.current = id;
    setHeld({ id, x: e.clientX, y: e.clientY, over: null });
  };
  const moveP = (e: RPointerEvent<HTMLElement>) => {
    if (heldRef.current === null) return;
    const over = colAt(e.clientX, e.clientY);
    setHeld((h) => (h ? { ...h, x: e.clientX, y: e.clientY, over } : h));
  };
  const up = (e: RPointerEvent<HTMLElement>, id: number) => {
    if (heldRef.current !== id) return;
    const col = colAt(e.clientX, e.clientY);
    heldRef.current = null;
    setHeld(null);
    if (col === null) return;
    stack(id, col);
  };

  /** 상자를 그 줄 맨 위에 올린다 */
  const stack = (id: number, col: number) => {
    const column = cargo[col];
    if (column.length >= ROWS) {
      setLoadMsg({ ok: false, text: "이 줄은 꽉 찼어요. 다른 줄에 쌓아요." });
      return;
    }
    setCargo(cargo.map((c, k) => (k === col ? [...c, id] : c.filter((x) => x !== id))));
    setLoadMsg(null);
  };

  /** 줄 맨 위 상자를 눌러 다시 내린다 */
  const unstack = (col: number) => {
    const column = cargo[col];
    if (!column.length || part !== "load") return;
    setCargo(cargo.map((c, k) => (k === col ? c.slice(0, -1) : c)));
    setLoadMsg(null);
  };

  const finishLoad = () => {
    let heavyUp = 0;
    const crushed: number[] = [];
    for (const column of cargo) {
      column.forEach((id, r) => {
        const b = boxes[id];
        if (b.tag === "heavy" && r > 0) heavyUp++;
        if (b.tag === "fragile" && r < column.length - 1) crushed.push(id);
      });
    }
    const fragileDown = crushed.length;
    loadBad.current = { heavyUp, fragileDown };
    if (fragileDown) {
      // 깔린 깨짐주의 상자가 깨지는 장면을 먼저 보여주고 결과로
      setBroken(crushed);
      setPart("break");
      setTimeout(() => score(heavyUp, fragileDown), 2200);
    } else score(heavyUp, 0);
  };

  const score = (heavyUp: number, fragileDown: number) => {
    change({ hp: -6 });
    if (heavyUp) {
      change({ perf: -3 * heavyUp, stress: 2 });
      note("bad", `무거운 상자 ${heavyUp}개를 다른 상자 위에 쌓았어요.`);
    }
    if (fragileDown) {
      mem.broken = true;
      change({ perf: -3 * fragileDown });
      note("bad", `깨지기 쉬운 상자 ${fragileDown}개 위에 다른 상자를 올렸어요.`);
    }
    if (!heavyUp && !fragileDown && grabbed.length) {
      change({ perf: 6 });
      note("good", "무거운 짐은 바닥에, 깨지기 쉬운 짐은 맨 위에 잘 쌓았어요.");
    }
    mem.boxes = grabbed.length;
    setPart("end");
  };

  if (part === "ready") {
    return (
      <div className="flex flex-col gap-4">
        <Guide goal={`내 구역(${zoneLabel}) 상자만 골라 트럭에 쌓기`} day={day} />
        <Panel>
          <p className="text-sm font-semibold text-[#1B2559]/70">오늘 내 구역</p>
          <p className="mt-1 text-2xl font-bold">{zoneLabel}</p>
          <p className="mt-1 text-sm font-semibold text-[#1B2559]/70">
            {WEATHER[day.weather].emoji} {WEATHER[day.weather].name} · {WEATHER[day.weather].line}
          </p>
          <p className="mt-2 leading-relaxed">상자 {COUNT}개가 벨트를 타고 지나가요. 내 구역 상자만 눌러서 꺼낸 다음, 트럭 짐칸에 직접 쌓아요.</p>
        </Panel>
        <Btn tone="primary" onClick={() => setPart("belt")} className="self-end">
          벨트 돌리기
        </Btn>
      </div>
    );
  }

  if (part === "belt" || part === "beltDone") {
    const left = Math.max(0, COUNT - Math.ceil((t - 0) / GAP));
    return (
      <div className="flex flex-col gap-4">
        <Guide goal={`${zoneLabel} 상자만 누르기`} day={day} />
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span className="rounded-full border-2 border-[#1B2559] bg-white px-3 py-1 font-bold">내 구역: {zoneLabel}</span>
          <span className="text-[#1B2559]/70">
            꺼낸 상자 {grabbed.length} · 놓친 상자 {missed} · 남은 상자 {part === "belt" ? left : 0}
          </span>
        </div>
        <div
          className="relative h-36 overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#56627F] shadow-[4px_4px_0_#1B2559]"
          style={{
            backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 18px, transparent 18px 36px)",
            backgroundPositionX: `${(t / 40) % 36}px`,
          }}
        >
          {part === "belt" &&
            boxes.map((b) => {
              const p = (t - b.id * GAP) / CROSS;
              if (p < 0 || p > 1 || grabbed.includes(b.id)) return null;
              const off = rejected.includes(b.id);
              return (
                <button
                  key={b.id}
                  onClick={() => grab(b)}
                  disabled={off}
                  aria-label={`${b.town} ${b.num}번지 상자${b.tag ? `, ${TAG[b.tag]}` : ""}`}
                  className={`absolute top-1/2 rounded-xl border-2 border-[#1B2559] bg-[#E8C48A] px-1 py-2 text-[#1B2559] shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${off ? "opacity-50" : ""}`}
                  style={{ width: W, left: `calc((100% + ${W}px) * ${p} - ${W}px)`, transform: "translateY(-50%)" }}
                >
                  <BoxFace b={b} />
                </button>
              );
            })}
          {part === "beltDone" && <p className="absolute inset-0 grid place-items-center text-lg font-bold text-white">벨트가 멈췄어요</p>}
        </div>
        {last && <Callout tone={last.ok ? "good" : "bad"}>{last.text}</Callout>}
        {part === "beltDone" && (
          <>
            <Result tone={missed ? "info" : "good"} title={missed ? `분류 끝! ${missed}개 놓쳤어요` : "분류 끝! 하나도 안 놓쳤어요"}>
              내 구역 상자 {grabbed.length}개를 꺼냈어요.
            </Result>
            {grabbed.length ? (
              <Btn tone="primary" onClick={() => setPart("load")} className="self-end">
                트럭에 싣기
              </Btn>
            ) : (
              <Btn tone="primary" onClick={finishLoad} className="self-end">
                다음으로
              </Btn>
            )}
          </>
        )}
      </div>
    );
  }

  const tile = (b: Box, extra = "") => (
    <span className={`flex h-full w-full flex-col items-center justify-center rounded-lg border-2 border-[#1B2559] bg-[#E8C48A] text-[11px] font-semibold leading-tight text-[#1B2559] shadow-[2px_2px_0_#1B2559] ${extra}`}>
      <span className="text-base leading-none">{b.tag === "heavy" ? "🏋️" : b.tag === "fragile" ? "🍷" : b.tag === "fresh" ? "🥬" : "📦"}</span>
      <span className="truncate">{b.town.slice(0, 3)}</span>
    </span>
  );
  const heldBox = held ? boxes[held.id] : null;
  const allStacked = pile.length === 0;

  return (
    <div className="flex flex-col gap-4" style={{ touchAction: held ? "none" : undefined }}>
      <Guide goal="무거운 짐은 바닥에, 깨지기 쉬운 짐은 맨 위에 쌓기" day={day} />
      <Panel>
        <p className="mb-2 text-sm font-semibold">🚚 내 트럭 짐칸 {held ? <span className="text-[#3A7BFF]">· 놓을 줄 위에서 손을 떼요</span> : <span className="text-[#1B2559]/60">· 맨 위 상자를 누르면 다시 내려요</span>}</p>
        <div className={`relative grid grid-cols-4 gap-1.5 rounded-xl border-2 border-[#1B2559] bg-[#56627F] p-2 pt-3 ${part === "break" ? "crt-rumble" : ""}`} style={{ touchAction: "none" }}>
          {part === "break" && (
            <div className="crt-flash pointer-events-none absolute inset-0 z-10 grid place-items-center rounded-xl" aria-hidden>
              <span className="crt-bang font-display text-5xl text-white drop-shadow-[3px_3px_0_#1B2559]">쨍그랑!</span>
            </div>
          )}
          {cargo.map((column, col) => (
            <div key={col} data-col={col} className={`flex flex-col-reverse gap-1 rounded-lg border-2 border-dashed p-1 transition-colors ${held?.over === col ? "border-[#FFE4A8] bg-white/20" : "border-white/20"}`} style={{ height: ROWS * 56 + 16 }}>
              {column.map((id, r) => (
                <button key={id} onClick={() => unstack(col)} disabled={part !== "load" || r !== column.length - 1} className={`relative h-12 w-full disabled:cursor-default ${part === "load" ? "slide-in" : ""} ${broken.includes(id) ? "crt-crush" : ""}`} aria-label={`${boxes[id].town} ${boxes[id].num}번지 상자 내리기`}>
                  {tile(boxes[id], broken.includes(id) ? "!bg-[#F7B8B0] opacity-70" : "")}
                  {broken.includes(id) && (
                    <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
                      <span className="crt-burst absolute text-4xl">💥</span>
                      {["-38px,-34px", "40px,-30px", "-34px,30px", "36px,34px", "0px,-44px"].map((d, k) => (
                        <span key={k} className="crt-shard absolute text-base" style={{ "--d": `translate(${d})`, animationDelay: `${k * 60}ms` } as React.CSSProperties}>
                          {k % 2 ? "✨" : "🔹"}
                        </span>
                      ))}
                    </span>
                  )}
                </button>
              ))}
              {column.length === 0 && <span className="h-12 w-full rounded-lg border border-white/20 text-center text-[10px] leading-[3rem] text-white/50">바닥</span>}
            </div>
          ))}
        </div>
      </Panel>

      {part === "break" && (
        <>
        <style>{`
          @keyframes crt-rumble { 0%,100% { transform: translate(0,0); } 10% { transform: translate(-6px,2px) rotate(-.6deg); } 20% { transform: translate(6px,-2px) rotate(.6deg); } 30% { transform: translate(-5px,3px); } 40% { transform: translate(5px,-3px); } 50% { transform: translate(-3px,1px); } 60% { transform: translate(3px,-1px); } 70% { transform: translate(-2px,0); } 80% { transform: translate(2px,0); } }
          .crt-rumble { animation: crt-rumble .9s ease-out; }
          @keyframes crt-flash { 0% { background: rgba(224,65,46,.0); } 8% { background: rgba(255,255,255,.85); } 20% { background: rgba(224,65,46,.55); } 100% { background: rgba(224,65,46,.25); } }
          .crt-flash { animation: crt-flash 1.4s ease-out forwards; }
          @keyframes crt-bang { 0% { opacity: 0; transform: scale(.2) rotate(-12deg); } 25% { opacity: 1; transform: scale(1.35) rotate(4deg); } 45% { transform: scale(1) rotate(-2deg); } 100% { opacity: 1; transform: scale(1.05); } }
          .crt-bang { animation: crt-bang 1.2s cubic-bezier(.2,.9,.3,1.3) .15s both; }
          @keyframes crt-crush { 0% { transform: none; } 15% { transform: translateY(4px) scaleY(.75) scaleX(1.12); } 35% { transform: translateY(2px) scaleY(.85) rotate(-3deg); } 55% { transform: translateY(3px) scaleY(.8) rotate(3deg); } 100% { transform: translateY(4px) scaleY(.78) rotate(-1deg); } }
          .crt-crush { animation: crt-crush .8s ease-out forwards; }
          @keyframes crt-burst { 0% { opacity: 0; transform: scale(.2); } 20% { opacity: 1; transform: scale(1.9); } 60% { opacity: 1; transform: scale(1.3); } 100% { opacity: .9; transform: scale(1.2); } }
          .crt-burst { animation: crt-burst 1s ease-out .1s both; }
          @keyframes crt-shard { 0% { opacity: 1; transform: translate(0,0) scale(.6); } 100% { opacity: 0; transform: var(--d) scale(1.3) rotate(120deg); } }
          .crt-shard { animation: crt-shard .9s ease-out .2s both; }
          @media (prefers-reduced-motion: reduce) { .crt-rumble, .crt-crush, .crt-shard, .crt-bang { animation: none; } }
        `}</style>
        <Result tone="bad" title="쨍그랑!" emoji="💥">
          깔려 있던 깨짐주의 상자 {broken.length}개가 깨졌어요.
        </Result>
        </>
      )}
      {part === "load" && (
        <Panel>
          <p className="mb-2 text-sm font-semibold">
            실을 상자 {pile.length}개 <span className="font-normal text-[#1B2559]/60">· 끌어서 짐칸 줄 위에 놓아요</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {pile.map((b) => (
              <button
                key={b.id}
                onPointerDown={(e) => down(e, b.id)}
                onPointerMove={moveP}
                onPointerUp={(e) => up(e, b.id)}
                onPointerCancel={(e) => up(e, b.id)}
                aria-label={`${b.town} ${b.num}번지 상자${b.tag ? `, ${TAG[b.tag]}` : ""}`}
                className={`w-[92px] cursor-grab touch-none select-none rounded-xl border-2 border-[#1B2559] bg-[#E8C48A] px-1 py-2 text-[#1B2559] shadow-[2px_2px_0_#1B2559] ${held?.id === b.id ? "opacity-30" : ""}`}
              >
                <BoxFace b={b} />
              </button>
            ))}
          </div>
          {allStacked && (
            <Btn tone="primary" onClick={finishLoad} className="mt-3 w-full">
              다 실었어요, 출발 준비
            </Btn>
          )}
        </Panel>
      )}
      {loadMsg && part === "load" && <Callout tone={loadMsg.ok ? "good" : "bad"}>{loadMsg.text}</Callout>}

      {heldBox &&
        createPortal(
          <div className="pointer-events-none fixed z-50 w-[92px] rounded-xl border-2 border-[#1B2559] bg-[#FFE4A8] px-1 py-2 text-[#1B2559] shadow-[4px_4px_0_#1B2559]" style={{ left: held!.x - 46, top: held!.y - 30, transform: "rotate(-4deg) scale(1.05)" }} aria-hidden>
            <BoxFace b={heldBox} />
          </div>,
          document.body,
        )}

      {part === "end" && (
        <>
          <Result tone={loadBad.current.fragileDown ? "bad" : loadBad.current.heavyUp ? "info" : "good"} title={loadBad.current.fragileDown ? "출발 준비 끝 · 깨진 상자가 있어요" : loadBad.current.heavyUp ? "출발 준비 끝 · 쌓은 게 조금 불안해요" : "출발 준비 끝 · 잘 쌓았어요"} emoji="🚚">
            상자 {grabbed.length}개를 트럭에 실었어요.{loadBad.current.fragileDown ? " 깨짐주의 상자 위에 다른 상자를 올려 안에서 깨졌어요. 배송 때 항의가 올 거예요." : ""}{loadBad.current.heavyUp ? " 무거운 상자가 위에 있어 차가 서면 무너질 수 있어요." : ""}
          </Result>
          <Btn tone="primary" onClick={done} className="self-end">
            적재 마치기
          </Btn>
        </>
      )}
    </div>
  );
}
