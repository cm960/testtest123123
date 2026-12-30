import { useEffect, useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const W = 10;
const H = 7;
const ROAD = 3;
const LIMIT = 70;
const STEP = 0.7;
type Cell = [number, number];
const dirs: Cell[] = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 위, 오른쪽, 아래, 왼쪽
/** 화면에서 그쪽이 어디인지 버튼에 같이 보여 주는 화살표 */
const arrow = ["↑", "→", "↓", "←"];
const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const inside = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H;

function reachable(from: Cell, to: Cell, mud: Set<string>) {
  const seen = new Set([from.join()]);
  const q = [from];
  while (q.length) {
    const c = q.shift()!;
    if (same(c, to)) return true;
    for (const [dx, dy] of dirs) {
      const n: Cell = [c[0] + dx, c[1] + dy];
      const k = n.join();
      if (!inside(...n) || mud.has(k) || seen.has(k)) continue;
      seen.add(k);
      q.push(n);
    }
  }
  return false;
}

function makeMap() {
  const start: Cell = [0, 6];
  for (;;) {
    const goals: Cell[] = [[pick([1, 2, 3, 4]), pick([0, 1])], [pick([5, 6, 7, 8]), pick([5, 6])], [9, 0]];
    const free: Cell[] = [];
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) if (y !== ROAD && !(x === 0 && y > 2) && !goals.some((g) => same(g, [x, y]))) free.push([x, y]);
    const mud = shuffle(free).slice(0, 11);
    const set = new Set(mud.map((m) => m.join()));
    if ([start, ...goals].slice(0, -1).every((p, i) => reachable(p, goals[i], set))) return { goals, mud, set, start };
  }
}

function Trooper({ lead, turn }: { lead: boolean; turn: number }) {
  return (
    <g transform={`rotate(${turn * 90})`} stroke="#1B2559" strokeWidth={0.05}>
      <ellipse cx={0} cy={0.06} rx={0.36} ry={0.2} fill="#7C8B57" />
      <circle r={0.24} fill={lead ? "#FFC93C" : "#A7B580"} />
      <path d="M-0.17 -0.17 Q0 -0.42 0.17 -0.17 Z" fill={lead ? "#E09B00" : "#7C8B57"} />
    </g>
  );
}

export default function March({ change, note, done, mem }: StageProps) {
  const map = useMemo(makeMap, []);
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const [msg, setMsg] = useState("");
  const g = useRef({
    squad: Array.from({ length: 4 }, () => [...map.start] as Cell),
    dir: 0, turn: 0, still: false, at: 0, left: LIMIT, mud: 0, near: 0,
    truck: null as number | null, wait: 13, honked: false,
  }).current;

  const finish = (arrived: boolean) => {
    setPhase("end");
    const slips = g.mud + g.near;
    change({ perf: arrived ? Math.max(-4, 12 - g.mud * 3 - g.near * 5) : -8, hp: -day.hp, stress: Math.min(10, slips * 2) });
    if (arrived && slips <= 1) note("good", "구령으로 분대를 안전하게 이끌었어요.");
    if (g.near) note("bad", "분대가 달리는 트럭 앞에 섰어요.");
    if (!arrived) note("bad", "분대를 제시간에 데려가지 못했어요.");
  };

  useTick(phase === "run", STEP * 1000, () => {
    g.left -= STEP;
    // 트럭: 막 건너기 시작한 분대가 다 지나갈 만큼 일찍 신호등이 빨개진다
    if (g.truck === null) {
      g.wait--;
      if (g.wait <= 0) {
        g.truck = -2;
        g.honked = false;
      }
    }
    const head = g.squad[0];
    if (!g.still) {
      const [dx, dy] = dirs[g.dir];
      const n: Cell = [head[0] + dx, head[1] + dy];
      if (!inside(...n)) {
        g.still = true;
        setMsg("연병장 끝이라 멈췄어요");
      } else {
        g.squad = [n, ...g.squad.slice(0, -1)];
        if (map.set.has(n.join())) {
          g.mud++;
          setMsg("진흙에 발이 빠졌어요");
        } else setMsg("");
        if (same(n, map.goals[g.at])) {
          g.at++;
          if (g.at >= map.goals.length) return finish(true);
          setMsg(g.at === 1 ? "장비를 챙겼어요" : "물을 챙겼어요");
        }
      }
    }
    if (g.truck !== null) {
      const blocked = g.squad.some((c) => c[1] === ROAD && c[0] >= g.truck! && c[0] <= g.truck! + 3);
      if (blocked) {
        if (!g.honked) {
          g.near++;
          setMsg("트럭이 급히 멈췄어요");
        }
        g.honked = true;
      } else g.truck += 2;
      if (g.truck > W) {
        g.truck = null;
        g.wait = 12 + Math.floor(Math.random() * 6);
      }
    }
    if (g.left <= 0) return finish(false);
    draw((n) => n + 1);
  });

  const steer = (d: -1 | 1) => {
    g.dir = (g.dir + d + 4) % 4;
    g.turn += d;
    g.still = false;
    draw((n) => n + 1);
  };
  const halt = () => {
    g.still = !g.still;
    draw((n) => n + 1);
  };

  useEffect(() => {
    if (phase !== "run") return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") steer(-1);
      else if (e.key === "ArrowRight") steer(1);
      else if (e.key === "ArrowDown") halt();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });

  const red = g.truck !== null || g.wait <= 6;
  const labels = ["장비", "물", "차량"];
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="장비와 물을 챙겨 차량까지 분대를 이끌어요." />
      {phase !== "end" && <TimeBar left={g.left} total={LIMIT} />}
      <div className="mx-auto w-full overflow-hidden rounded-3xl sm:max-w-[36rem] border-2 border-[#1B2559] bg-[#E9DDB8] shadow-[4px_4px_0_#1B2559]" data-march={JSON.stringify({ head: g.squad[0], dir: g.dir, still: g.still, at: g.at, goals: map.goals, mud: map.mud, red, truck: g.truck })}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full" role="img" aria-label="연병장 지도">
          <rect y={ROAD} width={W} height={1} fill="#8A90A6" />
          <path d={`M0 ${ROAD + 0.5} H${W}`} stroke="#fff" strokeWidth={0.06} strokeDasharray="0.4 0.35" />
          {map.mud.map(([x, y]) => (
            <path key={`${x},${y}`} d={`M${x + 0.12} ${y + 0.55} q0.05 -0.4 0.4 -0.33 q0.42 0 0.38 0.36 q-0.08 0.3 -0.42 0.25 q-0.34 0.04 -0.36 -0.28Z`} fill="#94714A" stroke="#6E5030" strokeWidth={0.04} />
          ))}
          {map.goals.map(([x, y], i) => i >= g.at && (
            <g key={i} transform={`translate(${x} ${y})`} opacity={i === g.at ? 1 : 0.55}>
              <rect x={0.04} y={0.14} width={0.92} height={0.72} rx={0.16} fill={i === g.at ? "#3A7BFF" : "#fff"} stroke="#1B2559" strokeWidth={0.06} />
              <text x={0.5} y={0.62} textAnchor="middle" fontSize={0.36} fontWeight={700} fill={i === g.at ? "#fff" : "#1B2559"}>{labels[i]}</text>
            </g>
          ))}
          <circle cx={0.3} cy={ROAD - 0.25} r={0.17} fill={red ? "#E0412E" : "#1E8E55"} stroke="#1B2559" strokeWidth={0.05} />
          <circle cx={W - 0.3} cy={ROAD + 1.25} r={0.17} fill={red ? "#E0412E" : "#1E8E55"} stroke="#1B2559" strokeWidth={0.05} />
          {[...g.squad].map((_, k) => g.squad.length - 1 - k).map((i) => (
            <g key={i} style={{ transform: `translate(${g.squad[i][0] + 0.5}px, ${g.squad[i][1] + 0.5}px)`, transition: `transform ${STEP}s linear` }}>
              <Trooper lead={i === 0} turn={i === 0 ? g.turn : facing(g.squad[i], g.squad[i - 1])} />
            </g>
          ))}
          {g.truck !== null && (
            <g style={{ transform: `translate(${g.truck}px, ${ROAD}px)`, transition: `transform ${STEP}s linear` }} stroke="#1B2559" strokeWidth={0.06}>
              <rect x={0} y={0.12} width={1.35} height={0.76} rx={0.08} fill="#66754A" />
              <rect x={1.38} y={0.17} width={0.55} height={0.66} rx={0.12} fill="#8C9B66" />
              <rect x={1.62} y={0.26} width={0.16} height={0.48} fill="#CFE6FF" />
            </g>
          )}
        </svg>
      </div>
      {phase === "ready" && (
        <>
          <p className="leading-relaxed">노란 철모가 맨 앞이에요. 왼쪽과 오른쪽은 분대가 걷는 방향이 기준이에요.</p>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>앞으로 가</Btn>
        </>
      )}
      {phase === "run" && (
        <>
          <p role="status" className="min-h-6 font-semibold">{msg || (red ? "도로에 트럭이 와요" : "")}</p>
          <div className="grid grid-cols-3 gap-3">
            <Btn className="!px-2 !py-5" onClick={() => steer(-1)}>왼쪽으로 <span aria-hidden="true">{arrow[(g.dir + 3) % 4]}</span></Btn>
            <Btn className="!px-2 !py-5" tone={g.still ? "on" : "plain"} onClick={halt}>{g.still ? "앞으로" : "제자리걸음"}</Btn>
            <Btn className="!px-2 !py-5" onClick={() => steer(1)}>오른쪽으로 <span aria-hidden="true">{arrow[(g.dir + 1) % 4]}</span></Btn>
          </div>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={g.at < 3 ? "bad" : g.mud + g.near <= 1 ? "good" : "info"} title={g.at < 3 ? "출발 시간을 넘겼어요" : "차량에 도착했어요"}>
            진흙 {g.mud}번, 트럭 앞 {g.near}번
          </Result>
          <Callout title="실제로는 이래요">여럿이 함께 움직일 땐 한 사람의 구령에 맞춰 사고를 막아요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>차량에 타기</Btn>
        </>
      )}
    </div>
  );
}

function facing(from: Cell, to: Cell) {
  const i = dirs.findIndex(([dx, dy]) => from[0] + dx === to[0] && from[1] + dy === to[1]);
  return Math.max(0, i);
}
