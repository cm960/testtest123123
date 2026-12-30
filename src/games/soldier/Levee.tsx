import { useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Meter, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const COLS = 6;
const LIMIT = 45;
const MAX = 8;
const BAG = 9; // 주머니 한 개의 높이
const FLOOR = 88;
/** 주머니 하나를 건네받는 시간(초). 낮은 칸부터 쌓으면 아슬아슬하게 막고, 아무 데나 쌓으면 모자란다. */
const SUPPLY = 1.8;

/** 가운데가 불룩하고 한쪽 끝을 묶은 모래주머니 */
function Bag({ x, y, w, fill }: { x: number; y: number; w: number; fill: string }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#1B2559" strokeWidth={0.6} strokeLinejoin="round" strokeLinecap="round">
      <path d={`M2.6 1.2 Q${w / 2} -1.2 ${w - 2} 1 Q${w + 0.6} ${BAG / 2} ${w - 2} ${BAG - 0.4} Q${w / 2} ${BAG + 0.9} 2.6 ${BAG - 0.5} Q1.6 6.4 0.3 7.2 Q1.2 4.6 0.3 2 Q1.6 2.6 2.6 1.2Z`} fill={fill} />
      <path d={`M2.8 2.6 Q3.6 4.6 2.8 6.6 M5.4 6.9 Q${w / 2} 8 ${w - 3.4} 6.6`} fill="none" strokeOpacity={0.45} />
    </g>
  );
}

export default function Levee({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    bags: Array.from({ length: COLS }, () => 2 + Math.floor(Math.random() * 2)),
    stock: 4, load: 0, t: 0, flood: 0, slip: -1, slipIn: 0, nextSlip: 5, used: 0,
  }).current;

  /** i번째 칸의 물 높이(주머니 개수 단위). 물결이 옆으로 지나간다. */
  const water = (i: number) => 1.5 + (g.t / LIMIT) * 3.6 * day.rain + Math.sin(g.t * 0.55 + i * 1.15) * 0.75;

  const finish = () => {
    setPhase("end");
    g.slip = -1;
    const f = g.flood;
    change({ perf: f < 25 ? 14 : f < 60 ? 5 : f < 100 ? -5 : -12, hp: -8 - day.hp, stress: f < 25 ? 3 : 8 });
    if (f < 25) note("good", "모래주머니로 마을을 물에서 지켰어요.");
    if (f >= 60) note("bad", "둑이 넘쳐 마을에 물이 찼어요.");
    note("hard", "젖은 모래주머니를 쉬지 않고 날랐어요.");
  };

  useTick(phase === "run", 100, () => {
    g.t += 0.1;
    if (g.stock < 5 && (g.load += 0.1) >= SUPPLY / day.rain) {
      g.load = 0;
      g.stock++;
    }
    if (g.slip < 0 && g.t >= g.nextSlip) {
      g.slip = Math.floor(Math.random() * COLS);
      g.slipIn = 1.6;
    } else if (g.slip >= 0 && (g.slipIn -= 0.1) <= 0) {
      g.bags[g.slip] = Math.max(0, g.bags[g.slip] - 1);
      g.slip = -1;
      g.nextSlip = g.t + 3 + Math.random() * 2;
    }
    for (let i = 0; i < COLS; i++) g.flood += Math.min(1.2, Math.max(0, water(i) - g.bags[i])) * 0.28;
    if (g.flood >= 100 || g.t >= LIMIT) {
      g.flood = Math.min(100, g.flood);
      return finish();
    }
    draw((n) => n + 1);
  });

  const put = (i: number) => {
    if (phase !== "run" || !g.stock || g.bags[i] >= MAX) return;
    g.stock--;
    g.bags[i]++;
    g.used++;
    draw((n) => n + 1);
  };

  const cw = 100 / COLS;
  const top = (i: number) => FLOOR - water(i) * BAG;
  let line = `M0 ${top(0)}`;
  for (let i = 0; i < COLS; i++) line += ` L${(i + 0.5) * cw} ${top(i)}`;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="물이 넘기 전에 낮은 곳부터 쌓아요." />
      {phase === "run" && <TimeBar left={LIMIT - g.t} total={LIMIT} />}
      <Meter label="마을에 찬 물" value={g.flood} bad />
      <div className="relative mx-auto w-full overflow-hidden rounded-3xl border-2 border-[#1B2559] shadow-[4px_4px_0_#1B2559] sm:max-w-[30rem]">
        <svg viewBox="0 10 100 90" className="block w-full bg-[#D5DEEA]" aria-hidden>
          <path d="M0 40 Q18 18 38 34 T74 26 T100 36 V100 H0Z" fill="#9FB48A" />
          <path d={`${line} L100 ${top(COLS - 1)} V100 H0Z`} fill="#4F8FC4" stroke="#1B2559" strokeWidth={0.6} />
          <rect y={FLOOR} width={100} height={12} fill="#A98658" />
          {g.bags.map((n, i) => {
            const over = water(i) > n;
            return (
              <g key={i} className={g.slip === i ? "shake" : ""} style={g.slip === i ? { animationIterationCount: "infinite" } : undefined}>
                {Array.from({ length: n }, (_, k) => (
                  <Bag key={k} x={i * cw + (k % 2 ? 0.7 : 0.1)} y={FLOOR - (k + 1) * BAG} w={cw - 0.8} fill={g.slip === i && k === n - 1 ? "#F2A25C" : k % 2 ? "#D9C391" : "#E6D3A5"} />
                ))}
                {over && <path d={`M${i * cw + 2} ${FLOOR - n * BAG - 1} h${cw - 4} l1 ${n * BAG + 11} h${-(cw - 2)}Z`} fill="#8CC4EE" fillOpacity={0.85} />}
              </g>
            );
          })}
        </svg>
        <div className="absolute inset-0 grid grid-cols-6">
          {g.bags.map((n, i) => (
            <button
              key={i}
              type="button"
              data-gap={(water(i) - n + (g.slip === i ? 1 : 0)).toFixed(2)}
              disabled={phase !== "run"}
              onPointerDown={() => put(i)}
              onKeyDown={(e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                put(i);
              }}
              className="touch-manipulation focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#3A7BFF]"
              aria-label={`${i + 1}번 칸, 모래주머니 ${n}개`}
            />
          ))}
        </div>
      </div>
      {phase !== "end" && (
        <div className="flex items-center gap-3">
          <span className="font-semibold">건네받은 주머니</span>
          <span className="flex gap-1.5" role="img" aria-label={`${g.stock}개`}>
            {Array.from({ length: 5 }, (_, i) => (
              <span key={i} className={`h-6 w-9 rounded-lg border-2 border-[#1B2559] ${i < g.stock ? "bg-[#E6D3A5]" : "border-dashed opacity-30"}`} />
            ))}
          </span>
        </div>
      )}
      {phase === "ready" && (
        <>
          <p className="leading-relaxed">쌓을 칸을 누르세요. 흔들리는 칸은 곧 무너져요.</p>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>둑 쌓기 시작하기</Btn>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={g.flood < 25 ? "good" : g.flood < 60 ? "info" : "bad"} title={g.flood < 25 ? "마을을 지켰어요" : g.flood < 60 ? "물이 조금 넘었어요" : "마을에 물이 찼어요"}>
            모래주머니 {g.used}개를 쌓았어요
          </Result>
          <Callout title="실제로는 이래요">큰비 피해가 나면 군인들이 둑을 쌓고 흙을 치우며 복구를 도와요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>장비 챙기기</Btn>
        </>
      )}
    </div>
  );
}
