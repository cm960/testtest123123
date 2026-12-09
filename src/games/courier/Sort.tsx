import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { createPortal } from "react-dom";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, dayOf } from "./data";
import { Guide } from "./Guide";

type Tag = "fragile" | "heavy" | "fresh";
type Box = { id: number; town: string; num: number; tag?: Tag; mine: boolean };
type Shelf = "up" | "down";

const GAP = 1700;
const CROSS = 6000;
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

function BoxFace({ b }: { b: Box }) {
  return (
    <span className="flex flex-col items-center leading-tight">
      <span className="font-bold">{b.town}</span>
      <span className="text-xs">{b.num}번지</span>
      {b.tag && <span className="mt-0.5 text-[11px] font-semibold">{TAG[b.tag]}</span>}
    </span>
  );
}

type Held = { id: number; x: number; y: number; over: Shelf | null };

export default function Sort({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const COUNT = day.boxCount;
  const END = (COUNT - 1) * GAP + CROSS + 300;
  const zoneLabel = `${day.zone[0]} · ${day.zone[1]}`;
  const boxes = useMemo(() => makeBoxes(day.zone, day.others, COUNT), [day, COUNT]);
  const [part, setPart] = useState<"ready" | "belt" | "end">("ready");
  const [t, setT] = useState(0);
  const [held, setHeld] = useState<Held | null>(null);
  const [placed, setPlaced] = useState<{ id: number; shelf: Shelf }[]>([]);
  const [rejected, setRejected] = useState<number[]>([]);
  const [missed, setMissed] = useState(0);
  const [last, setLast] = useState<{ ok: boolean; text: string } | null>(null);
  const placedRef = useRef<Set<number>>(new Set());
  const heldRef = useRef<number | null>(null);
  const resolved = useRef<Set<number>>(new Set());
  const counts = useRef({ wrong: 0, miss: 0, heavyUp: 0, fragileDown: 0 });
  const changeRef = useRef(change);
  changeRef.current = change;
  const noteRef = useRef(note);
  noteRef.current = note;
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (part !== "belt") return;
    const start = performance.now();
    let raf = 0;
    const tick = () => {
      const e = performance.now() - start;
      setT(e);
      for (const b of boxes) {
        if (resolved.current.has(b.id) || heldRef.current === b.id) continue;
        if (e > b.id * GAP + CROSS) {
          resolved.current.add(b.id);
          if (b.mine && !placedRef.current.has(b.id)) {
            counts.current.miss++;
            setMissed(counts.current.miss);
            changeRef.current({ perf: -3 });
            setLast({ ok: false, text: `${b.town} ${b.num}번지 상자를 놓쳤어요. 다른 기사님이 대신 찾아 줘야 했어요.` });
          }
        }
      }
      if (e >= END && heldRef.current === null) {
        finishRef.current();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [part, boxes, END]);

  finishRef.current = () => {
    const c = counts.current;
    changeRef.current({ hp: -6 });
    if (c.miss) noteRef.current("bad", `내 구역 상자 ${c.miss}개를 놓쳐서 다른 기사님이 대신 찾아 줘야 했어요.`);
    if (c.wrong) noteRef.current("bad", `다른 구역 상자를 ${c.wrong}번 잘못 집었어요.`);
    if (!c.miss && !c.wrong) noteRef.current("good", "새벽 분류 때 내 구역 상자만 하나도 빠짐없이 골라냈어요.");
    if (c.heavyUp) noteRef.current("bad", "무거운 상자를 트럭 위 칸에 실었어요.");
    if (c.fragileDown) noteRef.current("bad", "깨지기 쉬운 상자를 아래 칸에 실어 다른 상자에 눌리게 했어요.");
    if (!c.heavyUp && !c.fragileDown && placedRef.current.size) noteRef.current("good", "무거운 짐은 아래, 깨지기 쉬운 짐은 위에 잘 실었어요.");
    mem.boxes = placedRef.current.size;
    setPart("end");
  };

  const shelfAt = (x: number, y: number): Shelf | null => {
    const el = document.elementFromPoint(x, y)?.closest("[data-shelf]") as HTMLElement | null;
    return (el?.dataset.shelf as Shelf | undefined) ?? null;
  };

  const down = (e: RPointerEvent<HTMLButtonElement>, b: Box) => {
    if (part !== "belt" || placedRef.current.has(b.id) || rejected.includes(b.id) || heldRef.current !== null) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    heldRef.current = b.id;
    setHeld({ id: b.id, x: e.clientX, y: e.clientY, over: null });
  };
  const move = (e: RPointerEvent<HTMLButtonElement>) => {
    if (heldRef.current === null) return;
    const over = shelfAt(e.clientX, e.clientY);
    setHeld((h) => (h ? { ...h, x: e.clientX, y: e.clientY, over } : h));
  };
  const up = (e: RPointerEvent<HTMLButtonElement>, b: Box) => {
    if (heldRef.current !== b.id) return;
    const shelf = shelfAt(e.clientX, e.clientY);
    heldRef.current = null;
    setHeld(null);
    if (!shelf) return;
    drop(b, shelf);
  };

  const drop = (b: Box, shelf: Shelf) => {
    if (!b.mine) {
      counts.current.wrong++;
      change({ stress: 3 });
      setRejected((r) => [...r, b.id]);
      setLast({ ok: false, text: `${b.town}은 내 구역이 아니에요. 상자를 다시 벨트에 올려놓았어요.` });
      return;
    }
    placedRef.current.add(b.id);
    setPlaced((p) => [...p, { id: b.id, shelf }]);
    if (b.tag === "heavy" && shelf === "up") {
      counts.current.heavyUp++;
      change({ perf: -3, stress: 2 });
      setLast({ ok: false, text: "무거운 상자가 위 칸에서 흔들려요. 차가 멈출 때 떨어질 수 있어요." });
    } else if (b.tag === "fragile" && shelf === "down") {
      counts.current.fragileDown++;
      mem.broken = true;
      change({ perf: -2 });
      setLast({ ok: false, text: "깨지기 쉬운 상자를 아래 칸에 넣었어요. 위에 쌓인 상자에 눌릴 것 같아요." });
    } else if (b.tag === "heavy" || b.tag === "fragile") {
      change({ perf: 3 });
      setLast({ ok: true, text: b.tag === "heavy" ? "무거운 상자는 아래 칸에 든든하게!" : "깨지기 쉬운 상자는 위 칸에 살살!" });
    } else {
      change({ perf: 1 });
      setLast({ ok: true, text: `${b.town} ${b.num}번지, 내 구역 상자예요! 실었어요.` });
    }
  };

  if (part === "ready") {
    return (
      <div className="flex flex-col gap-4">
        <Guide goal={`내 구역(${zoneLabel}) 상자만 끌어서 트럭에 싣기`} day={day} />
        <Panel>
          <p className="text-sm font-semibold text-[#1B2559]/70">오늘 내 구역</p>
          <p className="mt-1 text-2xl font-bold">{zoneLabel}</p>
          <p className="mt-1 text-sm font-semibold text-[#1B2559]/70">
            {WEATHER[day.weather].emoji} {WEATHER[day.weather].name} · {WEATHER[day.weather].line}
          </p>
          <p className="mt-2 leading-relaxed">
            상자 {COUNT}개가 벨트를 타고 지나가요. 내 구역 상자를 <b>손으로 끌어서</b> 트럭 짐칸에 놓아요. 무거운 짐은 아래 칸, 깨지기 쉬운 짐은 위 칸이에요.
          </p>
        </Panel>
        <Btn tone="primary" onClick={() => setPart("belt")} className="self-end">
          벨트 돌리기
        </Btn>
      </div>
    );
  }

  const left = Math.max(0, COUNT - Math.ceil(t / GAP));
  const heldBox = held ? boxes[held.id] : null;

  const shelfRow = (s: Shelf, label: string, hint: string) => {
    const on = held?.over === s;
    return (
      <div
        data-shelf={s}
        className={`flex min-h-20 flex-wrap content-start items-start gap-1.5 p-2 transition-colors ${s === "up" ? "border-b-4 border-[#1B2559]" : ""} ${on ? "bg-[#DCEBFF]" : "bg-[#F3F6FF]"}`}
      >
        <span className="w-full text-xs font-bold text-[#1B2559]/60">
          {label} <span className="font-semibold text-[#1B2559]/40">· {hint}</span>
        </span>
        {placed
          .filter((x) => x.shelf === s)
          .map((x) => (
            <span key={x.id} className="slide-in rounded-lg border-2 border-[#1B2559] bg-[#E8C48A] px-1.5 py-0.5 text-xs font-semibold">
              📦{boxes[x.id].tag ? TAG[boxes[x.id].tag!].split(" ")[0] : ""}
            </span>
          ))}
        {held && <span className="w-full text-center text-xs font-semibold text-[#3A7BFF]">여기에 놓기</span>}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-4" style={{ touchAction: held ? "none" : undefined }}>
      <Guide goal={`${zoneLabel} 상자만 끌어서 칸에 놓기`} day={day} />
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <span className="rounded-full border-2 border-[#1B2559] bg-white px-3 py-1 font-bold">내 구역: {zoneLabel}</span>
        <span className="text-[#1B2559]/70">
          실은 상자 {placed.length} · 놓친 상자 {missed} · 남은 상자 {part === "belt" ? left : 0}
        </span>
      </div>

      <div
        className="relative h-36 overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#56627F] shadow-[4px_4px_0_#1B2559]"
        style={{
          touchAction: "none",
          backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,.12) 0 18px, transparent 18px 36px)",
          backgroundPositionX: `${(t / 40) % 36}px`,
        }}
      >
        {part === "belt" &&
          boxes.map((b) => {
            const p = (t - b.id * GAP) / CROSS;
            const isHeld = held?.id === b.id;
            if ((p < 0 || p > 1) && !isHeld) return null;
            if (placed.some((x) => x.id === b.id)) return null;
            const off = rejected.includes(b.id);
            return (
              <button
                key={b.id}
                onPointerDown={(e) => down(e, b)}
                onPointerMove={move}
                onPointerUp={(e) => up(e, b)}
                onPointerCancel={(e) => up(e, b)}
                disabled={off}
                aria-label={`${b.town} ${b.num}번지 상자${b.tag ? `, ${TAG[b.tag]}` : ""}`}
                className={`absolute top-1/2 cursor-grab touch-none select-none rounded-xl border-2 border-[#1B2559] bg-[#E8C48A] px-1 py-2 text-[#1B2559] shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${off ? "opacity-50" : ""} ${isHeld ? "opacity-0" : ""}`}
                style={{ width: W, left: `calc((100% + ${W}px) * ${Math.min(1, Math.max(0, p))} - ${W}px)`, transform: "translateY(-50%)" }}
              >
                <BoxFace b={b} />
              </button>
            );
          })}
        {part === "end" && <p className="absolute inset-0 grid place-items-center text-lg font-bold text-white">벨트가 멈췄어요</p>}
      </div>

      <p className="text-center text-sm font-semibold text-[#1B2559]/70">{held ? "⬇️ 트럭 칸 위에 놓아요" : "상자를 끌어서 아래 트럭 칸에 놓아요"}</p>

      <Panel>
        <p className="mb-2 text-sm font-semibold">🚚 내 트럭 짐칸</p>
        <div className="overflow-hidden rounded-xl border-2 border-[#1B2559]">
          {shelfRow("up", "위 칸", "깨지기 쉬운 짐")}
          {shelfRow("down", "아래 칸", "무거운 짐")}
        </div>
      </Panel>

      {last && <Callout tone={last.ok ? "good" : "bad"}>{last.text}</Callout>}

      {heldBox &&
        createPortal(
          <div
            className="pointer-events-none fixed z-50 rounded-xl border-2 border-[#1B2559] bg-[#FFE4A8] px-1 py-2 text-[#1B2559] shadow-[4px_4px_0_#1B2559]"
            style={{ width: W, left: held!.x - W / 2, top: held!.y - 28, transform: "rotate(-4deg) scale(1.05)" }}
            aria-hidden
          >
            <BoxFace b={heldBox} />
          </div>,
          document.body,
        )}

      {part === "end" && (
        <>
          <Result tone={counts.current.heavyUp || counts.current.fragileDown || missed || counts.current.wrong ? "info" : "good"} title={missed ? `출발 준비 끝 · ${missed}개 놓쳤어요` : "출발 준비 끝 · 하나도 안 놓쳤어요"} emoji="🚚">
            상자 {placed.length}개를 트럭에 실었어요.
          </Result>
          <Btn tone="primary" onClick={done} className="self-end">
            적재 마치기
          </Btn>
        </>
      )}
    </div>
  );
}
