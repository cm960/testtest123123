import { useEffect, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { CAR_COLORS, CarSide, Cop, Guide, Kid, StartCard, TimeBar, todayOf, useFrame } from "./Parts";

const LIMIT = 60;
const W = 400;
const H = 250;
const ROAD_TOP = 66;
const ROAD_MID = 116;
const ROAD_BOT = 166;
const CW_L = 175; // 횡단보도 x 범위
const CW_R = 225;
const STOP_B = 165; // 아래 차선(→) 정지선
const STOP_A = 235; // 위 차선(←) 정지선
const LANE_Y = [91, 141] as const;
const KID_TOPS = ["#FF9CC2", "#5CC8F2", "#A5E37A", "#FFB454", "#B79CFF", "#F4F6FB"];
const KID_BAGS = ["#FFD84D", "#E0412E", "#3A7BFF"];
const KID_SPEED = 42;

type Car = { id: number; lane: 0 | 1; x: number; v: number; target: number; color: string; skid: boolean; through?: boolean };
type KidT = { id: number; x: number; y: number; homeY: number; top: string; bag: string; state: "wait" | "cross" | "back" | "done"; arrived: number; hurry: boolean; late: boolean };

const rnd = (a: number, b: number) => a + Math.random() * (b - a);

function makePlan() {
  const total = 9 + Math.floor(Math.random() * 3);
  const plan: { at: number; n: number }[] = [];
  let left = total;
  let t = 2.5;
  while (left > 0) {
    const n = Math.min(left, 1 + Math.floor(Math.random() * 3));
    plan.push({ at: Math.min(t, 46), n });
    left -= n;
    t += rnd(3.5, 6.5);
  }
  return { total: total + 2, plan }; // 시작할 때 기다리는 둘 포함
}

/** 등굣길 건널목. 버튼을 꾹 누르는 동안 차가 서고, 차가 다 서면 아이들이 건넌다. */
export default function Crossing({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    t: 0,
    hold: false,
    wasHold: false,
    cars: [] as Car[],
    kids: [] as KidT[],
    ...makePlan(),
    planI: 0,
    seq: 0,
    spawnAt: [1.2, 0.4] as [number, number],
    clearFor: 0,
    stagger: 0,
    crossed: 0,
    hard: 0,
    danger: 0,
    horns: 0,
    late: 0,
    hornTimer: 0,
    hornFlash: 0,
    dangerFlash: 0,
    hint: 0, // 0 아직 안 누름, 1 눌러봄, 2 아이가 건너는 걸 봄
    hintFlash: 0,
  }).current;

  useEffect(() => {
    // 시작 화면에도 아이 둘이 기다리고 차가 서 있게
    g.kids = [mkKid(g, 0), mkKid(g, 0)];
    g.cars = [
      { id: 900, lane: 1, x: 60, v: 0, target: 70, color: CAR_COLORS[2], skid: false },
      { id: 901, lane: 0, x: 330, v: 0, target: 70, color: CAR_COLORS[1], skid: false },
    ];
    draw((n) => n + 1);
  }, [g]);

  const finish = () => {
    setPhase("end");
    g.hold = false;
    const { crossed, total, hard, danger, horns } = g;
    const base = crossed >= total ? 12 : crossed >= total - 2 ? 6 : 0;
    const perf = Math.max(-8, Math.min(15, base + 3 - danger * 4 - Math.min(hard, 3) - (horns > 4 ? 2 : 0)));
    change({ perf, hp: -5 - day.hp, stress: horns > 3 || danger ? 5 : 2 });
    if (crossed >= total && danger === 0) note("good", `아이 ${total}명을 모두 건네줬어요.`);
    else if (crossed < total) note("bad", `아이 ${total - crossed}명이 지각했어요.`);
    if (danger) note("bad", "아이가 건너는데 손을 내렸어요.");
    else if (hard >= 3) note("bad", `급정거가 ${hard}번 있었어요.`);
    note("hard", "한 시간 내내 서서 손을 들었어요.");
  };

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    const holdEdge = g.hold && !g.wasHold;
    const releaseEdge = !g.hold && g.wasHold;
    g.wasHold = g.hold;
    if (g.hold && g.hint === 0) g.hint = 1;

    // 차 나오기
    for (const lane of [0, 1] as const) {
      g.spawnAt[lane] -= dt;
      if (g.spawnAt[lane] > 0) continue;
      const inLane = g.cars.filter((c) => c.lane === lane);
      const last = inLane[inLane.length - 1];
      const roomy = !last || (lane === 1 ? last.x > 30 : last.x < W - 30);
      if (!roomy) continue;
      const v = rnd(62, 88);
      g.cars.push({ id: g.seq++, lane, x: lane === 1 ? -30 : W + 30, v, target: v, color: CAR_COLORS[Math.floor(Math.random() * CAR_COLORS.length)], skid: false });
      g.spawnAt[lane] = rnd(1.7, 3.4) / day.cars;
    }
    // 아이 도착
    while (g.planI < g.plan.length && g.t >= g.plan[g.planI].at) {
      for (let i = 0; i < g.plan[g.planI].n; i++) g.kids.push(mkKid(g, g.t));
      g.planI++;
    }

    const kidIn = (lane: 0 | 1) => g.kids.some((k) => (k.state === "cross" || k.state === "back") && (lane === 0 ? k.y <= ROAD_MID + 6 && k.y > ROAD_TOP - 8 : k.y > ROAD_MID + 6 && k.y <= ROAD_BOT + 8));

    // 차 움직이기
    let waiting = 0;
    for (const c of g.cars) {
      const dir = c.lane === 1 ? 1 : -1;
      const front = c.x + dir * 20;
      const d = c.lane === 1 ? STOP_B - front : front - STOP_A;
      let vmax = c.target;
      const stopHere = (c.lane === 1 ? front <= CW_L : front >= CW_R) && d > -2;
      if (c.through && !stopHere) c.through = false;
      if (holdEdge && stopHere && c.v > 40 && !c.skid) {
        // 손을 든 순간 너무 가까운 차는 못 서고 지나가고, 조금 가까운 차는 급정거
        if (d < 18) c.through = true;
        else if (d < 40) {
          c.skid = true;
          g.hard++;
          c.v = 0;
          c.x = c.lane === 1 ? STOP_B - 20 : STOP_A + 20;
        }
      }
      if (stopHere && !c.through && (g.hold || kidIn(c.lane))) vmax = Math.min(vmax, d < 3 ? 0 : (d - 2) * 2.5);
      const ahead = g.cars.filter((o) => o.lane === c.lane && o !== c && (c.lane === 1 ? o.x > c.x : o.x < c.x)).sort((a, b) => Math.abs(a.x - c.x) - Math.abs(b.x - c.x))[0];
      if (ahead) {
        const gap = Math.abs(ahead.x - c.x) - 42;
        vmax = Math.min(vmax, gap < 2 ? 0 : Math.max(ahead.v, (gap - 2) * 3));
      }
      c.v = c.v > vmax ? vmax : Math.min(vmax, c.v + 90 * dt);
      c.x += dir * c.v * dt;
      if (c.v < 2 && d > 0 && d < 140) waiting++;
    }
    g.cars = g.cars.filter((c) => c.x > -60 && c.x < W + 60);

    // 경적
    if (waiting >= 6) {
      g.hornTimer -= dt;
      if (g.hornTimer <= 0) {
        g.horns++;
        g.hornTimer = 1.6;
        g.hornFlash = 0.9;
      }
    } else g.hornTimer = Math.min(g.hornTimer, 0.5);
    g.hornFlash = Math.max(0, g.hornFlash - dt);
    g.dangerFlash = Math.max(0, g.dangerFlash - dt);
    g.hintFlash = Math.max(0, g.hintFlash - dt);

    // 건너도 되는지: 횡단보도 위에 차가 없고 다가오던 차가 다 섰을 때
    const onCw = g.cars.some((c) => c.x + 22 > CW_L - 4 && c.x - 22 < CW_R + 4);
    const moving = g.cars.some((c) => {
      const front = c.x + (c.lane === 1 ? 20 : -20);
      const d = c.lane === 1 ? STOP_B - front : front - STOP_A;
      return d > 0 && d < 90 && c.v > 3;
    });
    g.clearFor = g.hold && !onCw && !moving ? g.clearFor + dt : 0;

    // 아이들
    g.stagger -= dt;
    if (g.hold && g.clearFor >= 0.4 && g.stagger <= 0) {
      const k = g.kids.find((x) => x.state === "wait");
      if (k) {
        k.state = "cross";
        g.stagger = 0.45;
        if (g.hint === 1) {
          g.hint = 2;
          g.hintFlash = 3.5;
        }
      }
    }
    if (releaseEdge) {
      const onRoad = g.kids.filter((k) => k.state === "cross" && k.y > ROAD_TOP - 4);
      if (onRoad.length) {
        g.danger++;
        g.dangerFlash = 1.6;
        for (const k of onRoad) {
          if (k.y > ROAD_MID + 10) k.state = "back";
          else k.hurry = true;
        }
      }
    }
    for (const k of g.kids) {
      if (k.state === "cross") {
        k.y -= (k.hurry ? 75 : KID_SPEED) * dt;
        if (k.y <= 56) {
          k.state = "done";
          g.crossed++;
        }
      } else if (k.state === "back") {
        k.y += 70 * dt;
        if (k.y >= k.homeY) {
          k.y = k.homeY;
          k.state = "wait";
        }
      } else if (k.state === "wait" && !k.late && g.t - k.arrived > 14) {
        k.late = true;
        g.late++;
      }
    }

    const allIn = g.planI >= g.plan.length;
    const allDone = allIn && g.kids.every((k) => k.state === "done");
    const crossing = g.kids.some((k) => k.state === "cross");
    if (allDone || (g.t >= LIMIT && !crossing) || g.t >= LIMIT + 8) finish();
    draw((n) => n + 1);
  });

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    g.hold = true;
  };
  const up = () => {
    g.hold = false;
  };
  const holdRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (phase !== "run") return;
    holdRef.current?.focus({ preventScroll: true });
    const dn = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") {
        e.preventDefault();
        g.hold = true;
      }
    };
    const upk = (e: KeyboardEvent) => {
      if (e.code === "Space" || e.key === "Enter") g.hold = false;
    };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", upk);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", upk);
    };
  }, [phase, g]);

  const waitingKids = g.kids.filter((k) => k.state === "wait").length;
  const waitingCars = g.cars.filter((c) => c.v < 2).length;

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.crossed >= g.total && g.danger === 0 ? "good" : g.crossed >= g.total - 2 ? "info" : "bad"} title={`건넌 아이 ${g.crossed}/${g.total} · 급정거 ${g.hard} · 아찔 ${g.danger}`} emoji="🚸" />
        <Callout title="실제로는">차가 다 선 걸 보고 아이를 건네요, 손을 들자마자 건너면 뒤차가 못 서요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={phase === "ready" ? "아이들 모두 건네기, 급정거 없이" : `건넌 아이 ${g.crossed} / ${g.total}`} />
      {phase === "run" && <TimeBar left={LIMIT - g.t} total={LIMIT} />}

      <div className={`relative mx-auto w-full max-w-[600px] overflow-hidden rounded-3xl border-2 bg-[#9ED1F0] shadow-[4px_4px_0_#1B2559] ${g.dangerFlash > 0 ? "border-[#E0412E] ring-4 ring-[#E0412E]/50" : "border-[#1B2559]"}`}>
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="학교 앞 건널목" data-state={JSON.stringify({ t: Math.round(g.t), wait: waitingKids, cross: g.kids.filter((k) => k.state === "cross").length, crossed: g.crossed, total: g.total, cars: waitingCars, hard: g.hard, danger: g.danger, horns: g.horns })}>
          {/* 학교 */}
          <rect x={0} y={0} width={W} height={44} fill="#C9E7A1" />
          <rect x={120} y={4} width={160} height={40} rx={4} fill="#F7E3C0" stroke="#1B2559" strokeWidth={1.6} />
          {[135, 165, 195, 225, 255].map((x) => (
            <rect key={x} x={x} y={12} width={14} height={12} rx={2} fill="#9ED1F0" stroke="#1B2559" strokeWidth={1} />
          ))}
          <rect x={190} y={28} width={20} height={16} fill="#8A5A3C" stroke="#1B2559" strokeWidth={1} />
          <rect x={150} y={-2} width={100} height={10} rx={2} fill="#1B2559" />
          <text x={200} y={6} fontSize={7} fontWeight="bold" fill="#fff" textAnchor="middle">
            한빛초등학교
          </text>
          {[30, 70, 330, 370].map((x) => (
            <g key={x}>
              <rect x={x - 2} y={26} width={4} height={18} fill="#8A5A3C" />
              <circle cx={x} cy={22} r={12} fill="#6FA35F" stroke="#3E6238" strokeWidth={1.2} />
            </g>
          ))}
          {/* 보도 */}
          <rect x={0} y={44} width={W} height={ROAD_TOP - 44} fill="#D9DEE8" />
          <rect x={0} y={ROAD_BOT} width={W} height={H - ROAD_BOT} fill="#D9DEE8" />
          <line x1={0} y1={ROAD_TOP} x2={W} y2={ROAD_TOP} stroke="#1B2559" strokeWidth={1.2} />
          <line x1={0} y1={ROAD_BOT} x2={W} y2={ROAD_BOT} stroke="#1B2559" strokeWidth={1.2} />
          {/* 도로 */}
          <rect x={0} y={ROAD_TOP} width={W} height={ROAD_BOT - ROAD_TOP} fill="#5B6275" />
          <line x1={0} y1={ROAD_MID} x2={W} y2={ROAD_MID} stroke="#FFD84D" strokeWidth={2} strokeDasharray="12 10" />
          {/* 횡단보도 */}
          {Array.from({ length: 7 }, (_, i) => (
            <rect key={i} x={CW_L} y={ROAD_TOP + 4 + i * 14} width={CW_R - CW_L} height={8} fill="#F4F6FB" />
          ))}
          <line x1={STOP_B} y1={ROAD_MID + 2} x2={STOP_B} y2={ROAD_BOT - 2} stroke="#F4F6FB" strokeWidth={3} />
          <line x1={STOP_A} y1={ROAD_TOP + 2} x2={STOP_A} y2={ROAD_MID - 2} stroke="#F4F6FB" strokeWidth={3} />
          {/* 위 차선 차(왼쪽으로) */}
          {g.cars.filter((c) => c.lane === 0).map((c) => <CarSide key={c.id} x={c.x} y={LANE_Y[0]} color={c.color} flip skid={c.skid} />)}
          {/* 건너는 아이 중 위쪽 */}
          {g.kids.filter((k) => k.state !== "done" && k.y <= ROAD_MID).map((k) => <Kid key={k.id} x={k.x} y={k.y} top={k.top} bag={k.bag} step={k.state === "cross" ? g.t * 12 : 0} />)}
          {/* 아래 차선 차(오른쪽으로) */}
          {g.cars.filter((c) => c.lane === 1).map((c) => <CarSide key={c.id} x={c.x} y={LANE_Y[1]} color={c.color} skid={c.skid} />)}
          {g.kids.filter((k) => k.state !== "done" && k.y > ROAD_MID).map((k) => <Kid key={k.id} x={k.x} y={k.y} top={k.top} bag={k.bag} step={k.state === "cross" || k.state === "back" ? g.t * 12 : 0} />)}
          <Cop x={150} y={212} arm={g.hold} />
          {g.hold && (
            <g>
              <circle cx={136} cy={158} r={9} fill="#E0412E" stroke="#F4F6FB" strokeWidth={1.5} />
              <text x={136} y={161} fontSize={7} fontWeight="bold" fill="#fff" textAnchor="middle">
                정지
              </text>
            </g>
          )}
          {g.hornFlash > 0 && (
            <text x={waitingCars && g.cars.filter((c) => c.lane === 1 && c.v < 2).length >= 3 ? 60 : 340} y={ROAD_MID + 4} fontSize={12} fontWeight="bold" fill="#FFD84D" textAnchor="middle">
              경적
            </text>
          )}
          {g.dangerFlash > 0 && (
            <g>
              <rect x={100} y={100} width={200} height={28} rx={8} fill="#E0412E" />
              <text x={200} y={119} fontSize={13} fontWeight="bold" fill="#fff" textAnchor="middle">
                아이가 아직 건너는 중
              </text>
            </g>
          )}
          {g.hintFlash > 0 && (
            <g>
              <rect x={236} y={190} width={150} height={24} rx={8} fill="#1B2559" />
              <text x={311} y={206} fontSize={10} fontWeight="bold" fill="#fff" textAnchor="middle">
                다 건넌 뒤에 손을 떼요
              </text>
            </g>
          )}
          {phase === "run" && waitingKids > 0 && !g.hold && g.hint < 2 && (
            <text x={201} y={240} fontSize={9} fontWeight="bold" fill="#1B2559" textAnchor="middle">
              기다리는 아이 {waitingKids}명
            </text>
          )}
        </svg>
      </div>
      {phase === "ready" && (
        <StartCard day={day} label="건널목에 서기" onStart={() => setPhase("run")}>
          아이들이 모이면 차를 세우고 건너게 해요
        </StartCard>
      )}

      {phase === "run" && (
        <div className="flex flex-col items-center gap-1.5">
          <p className={`text-sm font-semibold ${g.hint === 0 ? "" : "invisible"}`}>버튼을 꾹 누르는 동안 차가 서요</p>
          <button
            ref={holdRef}
            type="button"
            onPointerDown={down}
            onPointerUp={up}
            onPointerCancel={up}
            onContextMenu={(e) => e.preventDefault()}
            aria-pressed={g.hold}
            className={`h-16 w-full max-w-xs touch-none select-none rounded-2xl border-2 border-[#1B2559] text-xl font-bold shadow-[4px_4px_0_#1B2559] transition-colors focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${g.hold ? "translate-y-0.5 bg-[#E0412E] text-white shadow-[1px_1px_0_#1B2559]" : "bg-white"}`}
          >
            {g.hold ? "차 세우는 중" : "🖐 차 세우기"}
          </button>
          <p className="text-xs text-[#1B2559]/60">기다리는 차 {waitingCars}대 · 6대 넘으면 경적이 울려요</p>
        </div>
      )}
    </div>
  );
}

function mkKid(g: { seq: number }, t: number): KidT {
  const homeY = 192 + Math.random() * 22;
  return {
    id: 1000 + g.seq++,
    x: 182 + Math.random() * 38,
    y: homeY,
    homeY,
    top: KID_TOPS[Math.floor(Math.random() * KID_TOPS.length)],
    bag: KID_BAGS[Math.floor(Math.random() * KID_BAGS.length)],
    state: "wait",
    arrived: t,
    hurry: false,
    late: false,
  };
}
