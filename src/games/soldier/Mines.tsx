import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import "./soldier.css";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const W = 100;
const H = 72;
const LIMIT = 80;
const REACH = 13;
const FAST = 9; // 0.1초에 이만큼 넘게 움직이면 신호가 안 잡힌다
type Spot = { x: number; y: number; mine: boolean };
type P = { x: number; y: number };
const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);

function bury(): Spot[] {
  const out: P[] = [];
  for (let tries = 0; out.length < 7; tries++) {
    if (tries > 400) {
      out.length = 0;
      tries = 0;
    }
    const p = { x: 8 + Math.random() * 84, y: 8 + Math.random() * 56 };
    if (out.every((o) => dist(o, p) > 20)) out.push(p);
  }
  return shuffle(out).map((p, i) => ({ ...p, mine: i < 4 }));
}

/** 지뢰는 둥근 물결, 고철은 뾰족한 물결 */
function wave(power: number, mine: boolean, t: number) {
  let d = "M0 30";
  for (let x = 0; x <= 200; x += 2) {
    const a = (x + t * 9) / 11;
    const v = mine ? Math.sin(a) : (Math.abs(((a * 1.7) % 2) - 1) * 2 - 1) * (Math.floor(a * 0.85) % 2 ? 1 : 0.35);
    d += ` L${x} ${30 - v * power * 25}`;
  }
  return d;
}

function Buried({ mine }: { mine: boolean }) {
  return mine ? (
    <>
      <circle r={3.4} fill="#66754A" />
      <circle r={1.3} fill="#A7B580" />
    </>
  ) : (
    <rect x={-1.8} y={-3} width={3.6} height={6} rx={0.8} fill="#C9CEDA" transform="rotate(35)" />
  );
}

/** 탐지 직전에 한 번 뜨는 그림 안내. 닫아야 시간이 흐른다. */
function HowTo({ onStart }: { onStart: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const [t, setT] = useState(0);
  useEffect(() => {
    box.current?.showModal();
  }, []);
  useTick(!window.matchMedia("(prefers-reduced-motion: reduce)").matches, 50, () => setT((n) => n + 0.5));
  const x = 50 + Math.sin(t * 0.07) * 30;
  return (
    <dialog
      ref={box}
      aria-labelledby="howto-title"
      onCancel={(e) => {
        e.preventDefault();
        onStart();
      }}
      className="howto m-auto w-[calc(100%-2rem)] max-w-md rounded-3xl border-2 border-[#1B2559] bg-white p-5 text-[#1B2559] shadow-[4px_4px_0_#1B2559]"
      style={{ wordBreak: "keep-all" }}
    >
      <h3 id="howto-title" className="text-xl font-bold">탐지기를 천천히 끌어요</h3>
      <svg viewBox="0 0 100 26" className="mt-3 block w-full rounded-2xl border-2 border-[#1B2559] bg-[#C9AE7C]" aria-hidden>
        <path d="M20 13 H80" stroke="#fff" strokeOpacity={0.4} strokeWidth={11} strokeLinecap="round" />
        <g transform={`translate(${x} 13)`} fill="none" stroke="#1B2559">
          <circle r={5} strokeWidth={2.6} />
          <circle r={5} strokeWidth={1.3} stroke="#FFC93C" />
          <path d="M3.6 3.6 L14 14" strokeWidth={1.6} />
        </g>
      </svg>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {[true, false].map((mine) => (
          <div key={String(mine)} className={`rounded-2xl border-2 p-3 text-center ${mine ? "border-[#E0412E] bg-[#FFE9E5]" : "border-[#1B2559]/30 bg-[#F1F3F8]"}`}>
            <svg viewBox="0 0 200 60" className="block h-14 w-full rounded-xl bg-[#1B2559]" preserveAspectRatio="none" aria-hidden>
              <path d={wave(0.85, mine, t)} fill="none" stroke="#9BE7A8" strokeWidth={3} />
            </svg>
            <svg viewBox="-6 -5 12 10" className="mx-auto mt-3 h-16" stroke="#1B2559" strokeWidth={0.5} aria-hidden>
              <Buried mine={mine} />
            </svg>
            <p className="mt-2 leading-snug">
              {mine ? "전파가 둥글면" : "뾰족하면"}
              <span className="block text-xl font-bold">{mine ? "지뢰" : "고철"}</span>
            </p>
          </div>
        ))}
      </div>
      <p className="mt-4 font-semibold">고철 말고 지뢰만 찾아야 해요.</p>
      <Btn tone="primary" className="mt-4 w-full" onClick={onStart}>지뢰 찾으러 가기</Btn>
    </dialog>
  );
}

export default function Mines({ change, note, done, mem }: StageProps) {
  const spots = useMemo(bury, []);
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "guide" | "run" | "end">("ready");
  const [flags, setFlags] = useState<P[]>([]);
  const [, draw] = useState(0);
  const g = useRef({ at: { x: 50, y: 66 } as P, was: { x: 50, y: 66 } as P, left: LIMIT, power: 0, mine: true, fast: false, t: 0, path: "M50 66" }).current;

  const got = spots.filter((s) => s.mine && flags.some((f) => dist(f, s) < 7)).length;
  const wrong = flags.filter((f) => !spots.some((s) => s.mine && dist(f, s) < 7)).length;

  const finish = () => {
    setPhase("end");
    change({ perf: got * 5 - (4 - got) * 4 - wrong * 2, hp: -day.hp - 3, stress: 4 + (4 - got) * 2 });
    if (got === 4) note("good", "숨은 지뢰를 모두 찾아 표시했어요.");
    if (got < 4) note("bad", `지뢰 ${4 - got}개를 찾지 못했어요.`);
    note("hard", "한 발짝마다 긴장하며 땅을 살폈어요.");
  };

  useTick(phase === "run", 100, () => {
    g.left -= 0.1;
    g.t++;
    const moved = dist(g.at, g.was);
    g.fast = moved > FAST;
    if (moved > 0.6) g.path += ` L${g.at.x.toFixed(1)} ${g.at.y.toFixed(1)}`;
    g.was = { ...g.at };
    const near = spots.reduce((a, b) => (dist(a, g.at) < dist(b, g.at) ? a : b));
    g.power = g.fast ? 0 : Math.max(0, 1 - dist(near, g.at) / REACH);
    g.mine = near.mine;
    if (g.left <= 0) return finish();
    draw((n) => n + 1);
  });

  const move = (e: PointerEvent<SVGSVGElement>) => {
    if (phase !== "run") return;
    const r = e.currentTarget.getBoundingClientRect();
    // 손가락에 가리지 않게 탐지판을 조금 위에 둔다
    const lift = e.pointerType === "touch" ? 9 : 0;
    g.at = {
      x: Math.max(2, Math.min(W - 2, ((e.clientX - r.left) / r.width) * W)),
      y: Math.max(2, Math.min(H - 2, ((e.clientY - r.top) / r.height) * H - lift)),
    };
  };
  const drag = (e: PointerEvent<SVGSVGElement>) => {
    if (e.buttons) move(e);
  };
  const key = (e: KeyboardEvent) => {
    const d = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!d || phase !== "run") return;
    e.preventDefault();
    g.at = { x: Math.max(2, Math.min(W - 2, g.at.x + d[0])), y: Math.max(2, Math.min(H - 2, g.at.y + d[1])) };
  };

  const bars = Math.ceil(g.power * 8);
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="지뢰 4개를 찾아 깃발로 표시해요." />
      {phase === "run" && <TimeBar left={g.left} total={LIMIT} />}
      {phase === "run" && (
          <Panel className="!p-3">
            <div className="flex items-center gap-4">
              <svg viewBox="0 0 200 60" className="h-16 min-w-0 flex-1 rounded-xl bg-[#1B2559]" preserveAspectRatio="none" aria-hidden data-power={g.power.toFixed(2)}>
                <path d={wave(g.power, g.mine, g.t)} fill="none" stroke="#9BE7A8" strokeWidth={2.5} />
              </svg>
              <div className="w-24 shrink-0">
                <p className="text-sm font-semibold" role="status">{g.fast ? "너무 빨라요" : bars > 5 ? "아주 가까워요" : bars ? "신호가 잡혀요" : "신호 없음"}</p>
                <div className="mt-1 flex h-6 items-end gap-0.5" aria-hidden>
                  {Array.from({ length: 8 }, (_, i) => (
                    <span key={i} className={`flex-1 rounded-sm ${i < bars ? (i > 5 ? "bg-[#E0412E]" : "bg-[#E09B00]") : "bg-[#1B2559]/15"}`} style={{ height: `${30 + i * 10}%` }} />
                  ))}
                </div>
              </div>
            </div>
          </Panel>
      )}
      <div className="mx-auto w-full overflow-hidden rounded-3xl sm:max-w-[34rem] border-2 border-[#1B2559] shadow-[4px_4px_0_#1B2559]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="block w-full cursor-crosshair touch-none select-none focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#3A7BFF]"
          tabIndex={0}
          role="application"
          aria-label="강가 땅. 끌거나 화살표 키로 탐지기를 움직여요"
          data-field={JSON.stringify(spots)}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            move(e);
          }}
          onPointerMove={drag}
          onKeyDown={key}
        >
          <rect width={W} height={H} fill="#C9AE7C" />
          <path d="M0 0 H100 V5 Q82 9 62 5 T24 6 T0 5Z" fill="#7DB4DE" stroke="#1B2559" strokeWidth={0.5} />
          {[[12, 20], [34, 34], [58, 17], [83, 27], [20, 55], [47, 57], [72, 48], [91, 62]].map(([x, y]) => (
            <path key={x} d={`M${x} ${y} q-2 -3 -3 -4 M${x} ${y} q0 -4 0 -5 M${x} ${y} q2 -3 3 -4`} stroke="#6B8A48" strokeWidth={0.9} fill="none" strokeLinecap="round" />
          ))}
          <path d={g.path} fill="none" stroke="#fff" strokeOpacity={0.38} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
          {phase === "end" && spots.map((s, i) => (
            <g key={i} transform={`translate(${s.x} ${s.y})`} stroke="#1B2559" strokeWidth={0.6}>
              <Buried mine={s.mine} />
            </g>
          ))}
          {flags.map((f, i) => (
            <g key={i} transform={`translate(${f.x} ${f.y})`} stroke="#1B2559" strokeWidth={0.6} strokeLinejoin="round">
              <path d="M0 0 V-10" strokeWidth={0.9} />
              <path d="M0 -10 L7 -7.6 L0 -5.2 Z" fill="#E0412E" />
            </g>
          ))}
          {phase !== "end" && (
            <g transform={`translate(${g.at.x} ${g.at.y})`} fill="none" stroke="#1B2559" pointerEvents="none">
              <circle r={5} strokeWidth={2.6} />
              <circle r={5} strokeWidth={1.3} stroke={g.power > 0.72 ? "#E0412E" : g.power > 0 ? "#FFC93C" : "#fff"} />
              <path d="M3.6 3.6 L13 14" strokeWidth={1.6} />
            </g>
          )}
        </svg>
      </div>
      {(phase === "ready" || phase === "guide") && (
        <Btn tone="primary" className="self-end" onClick={() => setPhase("guide")}>탐지 시작하기</Btn>
      )}
      {phase === "guide" && <HowTo onStart={() => setPhase("run")} />}
      {phase === "run" && (
        <>
          <div className="grid grid-cols-2 gap-3">
            <Btn tone="primary" className="!px-2" disabled={flags.length >= 6} onClick={() => setFlags((f) => [...f, { ...g.at }])}>깃발 꽂기 ({6 - flags.length})</Btn>
            <Btn className="!px-2" disabled={!flags.length} onClick={() => setFlags((f) => f.slice(0, -1))}>마지막 깃발 빼기</Btn>
          </div>
          <Btn className="self-end" disabled={!flags.length} onClick={finish}>탐지 끝내기</Btn>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={got === 4 ? "good" : got >= 2 ? "info" : "bad"} title={`지뢰 4개 중 ${got}개를 찾았어요`}>
            {wrong ? `엉뚱한 곳에 꽂은 깃발 ${wrong}개` : "잘못 꽂은 깃발은 없어요"}
          </Result>
          <Callout title="실제로는 이래요">지뢰처럼 보이는 물건은 만지지 말고 군부대나 경찰에 신고해요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>강둑으로 가기</Btn>
        </>
      )}
    </div>
  );
}
