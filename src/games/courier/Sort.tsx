import { useEffect, useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { WEATHER, dayOf } from "./data";
import { Guide } from "./Guide";

type Tag = "fragile" | "heavy" | "fresh";
type Box = { id: number; town: string; num: number; tag?: Tag; mine: boolean };
type Shelf = "up" | "down";

const GAP = 1600;
const CROSS = 5000;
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
  const [part, setPart] = useState<"ready" | "belt" | "beltDone" | "load" | "end">("ready");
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

  // 적재
  const [placed, setPlaced] = useState<{ id: number; shelf: Shelf }[]>([]);
  const [loadMsg, setLoadMsg] = useState<{ ok: boolean; text: string } | null>(null);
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
  const current = toLoad[placed.length];

  const place = (shelf: Shelf) => {
    if (!current) return;
    let msg: { ok: boolean; text: string };
    if (current.tag === "heavy" && shelf === "up") {
      loadBad.current.heavyUp++;
      change({ perf: -3, stress: 2 });
      msg = { ok: false, text: "무거운 쌀 상자가 위 칸에서 흔들려요. 차가 멈출 때 떨어질 수 있어요." };
    } else if (current.tag === "fragile" && shelf === "down") {
      loadBad.current.fragileDown++;
      mem.broken = true;
      change({ perf: -2 });
      msg = { ok: false, text: "깨지기 쉬운 상자를 아래 칸에 넣었어요. 위에 쌓인 상자에 눌릴 것 같아요." };
    } else if (current.tag === "heavy" || current.tag === "fragile") {
      change({ perf: 2 });
      msg = { ok: true, text: current.tag === "heavy" ? "무거운 상자는 아래 칸에 든든하게!" : "깨지기 쉬운 상자는 위 칸에 살살!" };
    } else {
      msg = { ok: true, text: "이 상자는 어느 칸이든 괜찮아요." };
    }
    const next = [...placed, { id: current.id, shelf }];
    setPlaced(next);
    setLoadMsg(msg);
    if (next.length >= toLoad.length) finishLoad();
  };

  const finishLoad = () => {
    const bad = loadBad.current;
    change({ hp: -6 });
    if (bad.heavyUp) note("bad", "무거운 상자를 트럭 위 칸에 실었어요.");
    if (bad.fragileDown) note("bad", "깨지기 쉬운 상자를 아래 칸에 실어 다른 상자에 눌리게 했어요.");
    if (!bad.heavyUp && !bad.fragileDown) note("good", "무거운 짐은 아래, 깨지기 쉬운 짐은 위에 잘 실었어요.");
    mem.boxes = grabbed.length;
    setPart("end");
  };

  if (part === "ready") {
    return (
      <div className="flex flex-col gap-4">
        <Guide goal={`내 구역(${zoneLabel}) 상자만 골라 싣기`} day={day} />
        <Panel>
          <p className="text-sm font-semibold text-[#1B2559]/70">오늘 내 구역</p>
          <p className="mt-1 text-2xl font-bold">{zoneLabel}</p>
          <p className="mt-1 text-sm font-semibold text-[#1B2559]/70">
            {WEATHER[day.weather].emoji} {WEATHER[day.weather].name} · {WEATHER[day.weather].line}
          </p>
          <p className="mt-2 leading-relaxed">상자 {COUNT}개가 벨트를 타고 지나가요. 내 구역 상자만 눌러서 꺼내요. 다른 동네 상자를 집으면 다시 올려놓아야 해요.</p>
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

  const shelfRow = (s: Shelf) => (
    <div className="flex min-h-16 flex-wrap items-end gap-1.5 border-b-4 border-[#1B2559] bg-[#F3F6FF] p-2">
      <span className="w-full text-xs font-bold text-[#1B2559]/60">{s === "up" ? "위 칸" : "아래 칸"}</span>
      {placed
        .filter((x) => x.shelf === s)
        .map((x) => (
          <span key={x.id} className="rounded-lg border-2 border-[#1B2559] bg-[#E8C48A] px-1.5 py-0.5 text-xs font-semibold">
            📦{boxes[x.id].tag ? TAG[boxes[x.id].tag!].split(" ")[0] : ""}
          </span>
        ))}
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <Guide goal="무거운 짐은 아래 칸, 깨지기 쉬운 짐은 위 칸" day={day} />
      <Panel>
        <p className="mb-2 text-sm font-semibold">🚚 내 트럭 짐칸</p>
        <div className="overflow-hidden rounded-xl border-2 border-[#1B2559]">
          {shelfRow("up")}
          {shelfRow("down")}
        </div>
        <p className="mt-2 text-sm text-[#1B2559]/70">규칙: 무거운 짐은 아래, 깨지기 쉬운 짐은 위.</p>
      </Panel>
      {part === "load" && current && (
        <Panel className="flex flex-col items-center gap-3">
          <p className="text-sm text-[#1B2559]/70">
            실을 상자 {placed.length + 1} / {toLoad.length}
          </p>
          <div className="rounded-xl border-2 border-[#1B2559] bg-[#E8C48A] px-5 py-3 shadow-[3px_3px_0_#1B2559]">
            <BoxFace b={current} />
          </div>
          <div className="grid w-full grid-cols-2 gap-3">
            <Btn onClick={() => place("up")}>⬆️ 위 칸</Btn>
            <Btn onClick={() => place("down")}>⬇️ 아래 칸</Btn>
          </div>
        </Panel>
      )}
      {loadMsg && <Callout tone={loadMsg.ok ? "good" : "bad"}>{loadMsg.text}</Callout>}
      {part === "end" && (
        <>
          <Result tone={loadBad.current.heavyUp || loadBad.current.fragileDown || !grabbed.length ? "info" : "good"} title="출발 준비 끝" emoji="🚚">
            상자 {grabbed.length}개를 트럭에 실었어요.
          </Result>
          <Btn tone="primary" onClick={done} className="self-end">
            적재 마치기
          </Btn>
        </>
      )}
    </div>
  );
}
