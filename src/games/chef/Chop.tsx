import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, todayOf, useFrame } from "./Parts";

type Veg = { name: string; way: string; size: number; speed: number; n: number; skin: string; inside: string; h: number };
const base: Veg[] = [
  { name: "무", way: "찌개에 넣게 도톰하게", size: 13, speed: 10, n: 6, skin: "#F4F6EC", inside: "#FFFFFF", h: 25 },
  { name: "당근", way: "볶음에 넣게 얄팍하게", size: 7.5, speed: 9.5, n: 8, skin: "#F28A2E", inside: "#FFB061", h: 17 },
  { name: "대파", way: "위에 올리게 송송", size: 4.6, speed: 8.2, n: 10, skin: "#79B752", inside: "#D8EDBE", h: 10 },
];
const KNIFE = 46;
const MID = 27;

export default function Chop({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const vegs = useMemo(() => base.map((v) => ({ ...v, speed: v.speed * (0.9 + Math.random() * 0.25) })), []);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"ready" | "run" | "cut" | "end">("ready");
  const [cuts, setCuts] = useState<number[]>([]);
  const [all, setAll] = useState<number[]>([]);
  const [, draw] = useState(0);
  const g = useRef({ out: 0, chop: 0 }).current;
  const v = vegs[i];
  const good = (c: number, size = v.size) => Math.abs(c - size) <= size * 0.24;
  const last = i + 1 >= vegs.length;

  useFrame(phase === "run", (dt) => {
    // 손에 익을수록 조금씩 빨라진다
    g.out += v.speed * (1 + cuts.length * 0.035) * dt;
    g.chop = Math.max(0, g.chop - dt * 6);
    if (g.out > v.size * 2) cut();
    draw((n) => n + 1);
  });

  const cut = () => {
    if (phase !== "run" || g.out < 1) return;
    const next = [...cuts, g.out];
    g.out = 0;
    g.chop = 1;
    setCuts(next);
    if (next.length < v.n) return;
    const ok = next.filter((c) => good(c)).length / v.n;
    const total = [...all, ok];
    setAll(total);
    change({ perf: ok >= 0.7 ? 5 : ok >= 0.4 ? 1 : -4, hp: -2 });
    if (last) {
      const avg = total.reduce((a, b) => a + b, 0) / total.length;
      change({ hp: -day.hp, stress: avg >= 0.7 ? 0 : 4 });
      if (avg >= 0.7) note("good", "재료를 고른 두께로 썰었어요.");
      if (avg < 0.4) note("bad", "재료 두께가 들쭉날쭉했어요.");
      note("hard", "문 열기 전부터 서서 재료를 손질했어요.");
    }
    setPhase(last ? "end" : "cut");
  };

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key !== " " || phase !== "run") return;
      e.preventDefault();
      if (!e.repeat) cut();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const rest = Math.max(0, v.n - cuts.length) * v.size + 14;
  const left = KNIFE - g.out;
  const right = left + rest;
  // 겉면 무늬가 함께 밀려야 재료가 움직이는 게 보인다
  const marks = Array.from({ length: 20 }, (_, k) => right - 9 - k * 6.5).filter((m) => m > left + 3.5 && m < 102);
  const top = MID - v.h / 2;
  const ok = cuts.filter((c) => good(c)).length;
  const lift = g.chop > 0 ? 0 : 11;
  let x = 3;
  const avg = all.length ? all.reduce((a, b) => a + b, 0) / all.length : 0;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="점선에 닿을 때 썰어 두께를 맞춰요." />
      <div className="flex items-baseline justify-between">
        <p>
          <b className="text-xl">{v.name}</b> <span className="ml-1">{v.way}</span>
        </p>
        <span className="text-sm text-[#1B2559]/70">재료 {i + 1} / {vegs.length}</span>
      </div>
      <button
        type="button"
        tabIndex={-1}
        aria-hidden
        onPointerDown={cut}
        data-chop={phase === "run" ? (g.out / v.size).toFixed(3) : ""}
        className="block w-full touch-manipulation overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#E9C48F] shadow-[4px_4px_0_#1B2559]"
      >
        <svg viewBox="0 0 100 66" className="block w-full">
          <path d="M0 10 H100 M0 46 H100" stroke="#D3A768" strokeWidth={0.8} />
          <rect y={48} width={100} height={18} fill="#D3A768" />
          <g stroke="#1B2559" strokeWidth={0.7} strokeLinejoin="round">
            <path d={`M${left} ${top} H${right - 5} Q${right} ${MID} ${right - 5} ${top + v.h} H${left} Z`} fill={v.skin} />
            <path d={marks.map((m, k) => `M${m} ${top + v.h * (k % 2 ? 0.62 : 0.2)} v${v.h * 0.18}`).join(" ")} fill="none" strokeOpacity={0.4} strokeLinecap="round" />
            <ellipse cx={left} cy={MID} rx={Math.min(2.6, v.h / 6)} ry={v.h / 2} fill={v.inside} />
            {v.name === "당근" && cuts.length < v.n && <path d={`M${right - 3} ${MID - 3} q8 -6 12 -4 M${right - 2} ${MID} q8 -1 13 1 M${right - 3} ${MID + 3} q6 4 11 4`} fill="none" stroke="#5B9A45" strokeWidth={2} />}
          </g>
          <path d={`M${KNIFE - v.size} 9 V44`} stroke="#E0412E" strokeWidth={0.9} strokeDasharray="2 1.6" />
          <g transform={`translate(${KNIFE} ${-lift})`} stroke="#1B2559" strokeWidth={0.7} strokeLinejoin="round">
            <path d="M-0.9 12 H1.6 V43 L-0.9 45 Z" fill="#E8ECF4" />
            <rect x={-1.6} y={0} width={4} height={13} rx={1.6} fill="#6E4B35" />
          </g>
          {cuts.map((c, k) => {
            const w = Math.max(1.2, c * 0.86);
            const at = x;
            x += w + 1.2;
            return <rect key={k} x={at} y={51.5} width={w} height={11} rx={Math.min(1.4, w / 3)} fill={v.inside} stroke={good(c) ? "#1E8E55" : "#E0412E"} strokeWidth={1.1} />;
          })}
        </svg>
      </button>
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>칼 잡기</Btn>}
      {phase === "run" && (
        <Btn data-act="cut" tone="primary" className="touch-manipulation select-none !py-5 text-lg" onPointerDown={cut} onKeyDown={(e) => e.key === "Enter" && !e.repeat && cut()}>
          썰기
        </Btn>
      )}
      {phase === "cut" && (
        <Panel className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-semibold" role="status">{v.n}조각 중 {ok}조각이 고르게 썰렸어요</p>
          <Btn
            tone="primary"
            onClick={() => {
              g.out = 0;
              setCuts([]);
              setI(i + 1);
              setPhase("run");
            }}
          >
            {vegs[i + 1].name} 썰기
          </Btn>
        </Panel>
      )}
      {phase === "end" && (
        <>
          <Result tone={avg >= 0.7 ? "good" : avg >= 0.4 ? "info" : "bad"} title={avg >= 0.7 ? "두께가 고르게 나왔어요" : avg >= 0.4 ? "두께가 조금 달라요" : "두께가 들쭉날쭉해요"}>
            고르게 썬 조각 {Math.round(avg * 100)}%
          </Result>
          <Callout title="실제로는 이래요">두께가 같아야 한 냄비에서 똑같이 익어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>재료 통에 담기</Btn>
        </>
      )}
    </div>
  );
}
