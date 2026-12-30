import { memo, useMemo, useRef, useState } from "react";
import { josa, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, TimeBar, todayOf, useFrame } from "./Parts";

const C = 6;
const R = 5;
const GAP = 60;
const PAD = 36;
const W = PAD * 2 + GAP * (C - 1);
const H = PAD * 2 + GAP * (R - 1);
const N = "#1B2559";
const HOME = 2 * C;
const LIMIT = 50;
const SEATS = 2;
/** 네거리 하나를 가는 데 걸리는 시간(초) */
const STEP = 0.55;
/** 물이 차오른 뒤 길이 막히기까지(초) */
const WARN = 3;
const xy = (n: number) => [PAD + (n % C) * GAP, PAD + Math.floor(n / C) * GAP] as const;
const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const edges: string[] = [];
const next: number[][] = Array.from({ length: C * R }, () => []);
for (let n = 0; n < C * R; n++)
  for (const m of [n % C < C - 1 ? n + 1 : -1, n + C < C * R ? n + C : -1])
    if (m > 0) {
      edges.push(key(n, m));
      next[n].push(m);
      next[m].push(n);
    }
/** 물에 잠기지 않은 길로 가장 짧게 */
function route(from: number, to: number, shut: Set<string>): number[] | null {
  const back = new Map<number, number>([[from, from]]);
  const line = [from];
  for (const n of line) {
    if (n === to) break;
    for (const m of next[n]) if (!back.has(m) && !shut.has(key(n, m))) back.set(m, n), line.push(m);
  }
  if (!back.has(to)) return null;
  const out: number[] = [];
  for (let n = to; n !== from; n = back.get(n)!) out.unshift(n);
  return out;
}

const marks = ["시계탑", "분수", "극장", "시장"];
const who = ["여행 온 가족", "유학생 둘", "할머니와 손자", "신혼부부", "출장 온 회사원", "배낭여행객"];
type Team = { id: number; name: string; at: number; mark?: string; due?: number; state: "wait" | "in" | "safe" | "lost" };

export default function Rescue({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const set = useMemo(() => {
    const far = shuffle(Array.from({ length: C * R }, (_, i) => i).filter((n) => (route(HOME, n, new Set())?.length ?? 0) >= 2));
    const spots: number[] = [];
    for (const n of far) if (spots.length < 8 && spots.every((s) => (route(s, n, new Set())?.length ?? 0) >= 2)) spots.push(n);
    for (const n of far) if (spots.length < 8 && !spots.includes(n)) spots.push(n);
    const names = shuffle(who);
    const signs = shuffle(marks).map((name, i) => ({ name, at: spots[i < 2 ? i : i + 4] }));
    const teams = names.map((name, i): Team => ({ id: i, name, at: spots[i], mark: i < 2 ? signs[i].name : undefined, due: i === 2 ? 17 : i === 3 ? 30 : undefined, state: "wait" }));
    return { signs, teams };
  }, []);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({ t: 0, at: HOME, to: HOME, k: 0, path: [] as number[], teams: set.teams.map((t) => ({ ...t })), wet: new Map<string, number>(), shut: new Set<string>(), rain: 2.5, msg: "가고 싶은 곳까지 길을 그려요. 빨간 숫자는 그 팀이 기다려 주는 초예요", bad: false, side: 1 }).current;
  const pen = useRef(false);
  const inside = g.teams.filter((t) => t.state === "in");
  const safe = g.teams.filter((t) => t.state === "safe").length;

  const say = (text: string, bad = false) => {
    g.msg = text;
    g.bad = bad;
  };
  const tip = () => g.path[g.path.length - 1] ?? g.to;
  const extend = (n: number, fresh: boolean) => {
    if (fresh) g.path = [];
    if (n === tip()) return;
    if (!fresh && g.path[g.path.length - 2] === n) return void g.path.pop();
    const more = route(tip(), n, g.shut);
    if (more) g.path.push(...more);
  };
  const aim = (e: React.PointerEvent<SVGSVGElement>, fresh: boolean) => {
    const b = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - b.left) / b.width) * W;
    const y = ((e.clientY - b.top) / b.height) * H;
    const c = Math.max(0, Math.min(C - 1, Math.round((x - PAD) / GAP)));
    const r = Math.max(0, Math.min(R - 1, Math.round((y - PAD) / GAP)));
    const n = r * C + c;
    const [nx, ny] = xy(n);
    if (!fresh && Math.hypot(nx - x, ny - y) > 23) return;
    extend(n, fresh);
  };
  const arrive = (n: number) => {
    if (n === HOME && inside.length) {
      inside.forEach((t) => (t.state = "safe"));
      say(`${inside.length}팀이 대사관에 도착했어요`);
      return;
    }
    const t = g.teams.find((q) => q.state === "wait" && q.at === n);
    if (!t) return;
    if (g.teams.filter((q) => q.state === "in").length >= SEATS) return say("차가 꽉 찼어요. 대사관에 먼저 내려 줘요", true);
    t.state = "in";
    say(`${t.name}, 탔어요`);
  };
  const end = () => {
    const n = g.teams.filter((t) => t.state === "safe").length;
    change({ perf: n * 4 - 11, hp: -7 - day.hp, stress: n >= 5 ? 5 : 11 });
    if (n === 6) note("good", "우리 국민 여섯 팀을 모두 데려왔어요.");
    else if (n >= 4) note("good", `우리 국민 ${n}팀을 직접 데려왔어요.`);
    else note("bad", `여섯 팀 중 ${n}팀만 데려왔어요.`);
    note("hard", "한밤중 전화에 바로 뛰어나갔어요.");
    setPhase("end");
  };

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    for (const [e, at] of g.wet) if (g.t - at > WARN) g.shut.add(e), g.wet.delete(e);
    if (g.t > g.rain && g.shut.size < 13) {
      g.rain = g.t + day.flood;
      const needs = [g.to, ...g.teams.filter((t) => t.state === "wait").map((t) => t.at)];
      const able = shuffle(edges).find((e) => {
        if (g.shut.has(e) || g.wet.has(e)) return false;
        const test = new Set([...g.shut, ...g.wet.keys(), e]);
        return needs.every((n) => route(HOME, n, test));
      });
      if (able) g.wet.set(able, g.t);
    }
    for (const t of g.teams)
      if (t.state === "wait" && t.due && g.t > t.due) {
        t.state = "lost";
        say(`${josa(t.name, "은", "는")} 이 나라 구조대가 데려갔어요`, true);
      }
    if (g.at === g.to && g.path.length) {
      const n = g.path[0];
      if (g.shut.has(key(g.at, n))) {
        g.path = [];
        say("물이 차서 막혔어요. 다른 길로 가요", true);
      } else {
        g.path.shift();
        g.to = n;
        g.k = 0;
        const dx = (n % C) - (g.at % C);
        if (dx) g.side = dx;
      }
    }
    if (g.at !== g.to) {
      g.k += dt / STEP;
      if (g.k >= 1) {
        g.at = g.to;
        g.k = 0;
        arrive(g.at);
      }
    }
    if (g.t >= LIMIT || g.teams.every((t) => t.state === "safe" || t.state === "lost")) return end();
    draw((n) => n + 1);
  });

  const [ax, ay] = xy(g.at);
  const [bx, by] = xy(g.to);
  const vx = ax + (bx - ax) * g.k;
  const vy = ay + (by - ay) * g.k;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="물이 차오르기 전에 여섯 팀을 대사관으로 데려와요." />
      {phase === "ready" && (
        <>
          <Callout title="밤 11시, 강이 넘쳤어요">차에는 두 팀까지 탈 수 있어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>차 몰고 나가기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <TimeBar left={LIMIT - g.t} total={LIMIT} />
          <div className="flex items-center justify-between font-semibold">
            <span>차 안 {inside.length}/{SEATS}</span>
            <span>대사관 도착 {safe}/6</span>
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            tabIndex={0}
            role="application"
            aria-label="물이 차오르는 도시 지도. 끌거나 화살표 키로 차를 움직여요"
            data-sim={JSON.stringify({ to: g.to, idle: g.at === g.to && !g.path.length, load: inside.length, wait: g.teams.filter((t) => t.state === "wait").map((t) => [t.at, t.due ?? 99]) })}
            className="w-full cursor-pointer touch-none select-none rounded-3xl border-2 border-[#1B2559] bg-[#33406B] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              pen.current = true;
              aim(e, true);
            }}
            onPointerMove={(e) => pen.current && aim(e, false)}
            onPointerUp={() => (pen.current = false)}
            onPointerCancel={() => (pen.current = false)}
            onKeyDown={(e) => {
              const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
              if (!dx && !dy) return;
              e.preventDefault();
              const n = tip() + dx + dy * C;
              if (next[tip()].includes(n) && !g.shut.has(key(tip(), n))) g.path.push(n);
            }}
          >
            <Streets />
            {[...g.wet.keys(), ...g.shut].map((e) => {
              const [a, b] = e.split("-").map(Number);
              const [x1, y1] = xy(a);
              const [x2, y2] = xy(b);
              const wet = g.wet.has(e);
              const mx = (x1 + x2) / 2;
              const my = (y1 + y2) / 2;
              return (
                <g key={e} opacity={wet ? 0.45 + 0.35 * Math.sin(g.t * 9) : 1}>
                  <path d={`M${x1 + (x2 - x1) * 0.2} ${y1 + (y2 - y1) * 0.2} L${x2 - (x2 - x1) * 0.2} ${y2 - (y2 - y1) * 0.2}`} stroke="#3FA9F5" strokeWidth={17} strokeLinecap="round" />
                  {!wet && <path d={`M${mx - 6} ${my - 6} l12 12 m0 -12 l-12 12`} stroke="#fff" strokeWidth={3.4} strokeLinecap="round" />}
                </g>
              );
            })}
            <path d={`M${vx} ${vy} L${bx} ${by} ${g.path.map((n) => `L${xy(n).join(" ")}`).join(" ")}`} fill="none" stroke="#FFC93C" strokeWidth={6} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 10" />
            {set.signs.map((s) => <Sign key={s.name} name={s.name} at={s.at} />)}
            <Embassy />
            {g.teams.filter((t) => t.state === "wait" && !t.mark).map((t) => {
              const [x, y] = xy(t.at);
              const hot = t.due ? Math.max(0, Math.ceil(t.due - g.t)) : null;
              return (
                <g key={t.id} transform={`translate(${x} ${y})`} stroke={N} strokeWidth={2}>
                  <circle r={16} fill={hot === null ? "#fff" : "#FF6B57"} />
                  {hot === null ? <><path d="M-8 9 q0 -10 8 -10 q8 0 8 10 z" fill="#D79BEA" /><circle cy={-5} r={5} fill="#F6CDA8" /></> : <text y={6} textAnchor="middle" fontSize={17} fontWeight={800} fill="#fff" stroke="none">{hot}</text>}
                </g>
              );
            })}
            <g transform={`translate(${vx} ${vy}) scale(${g.side} 1)`} stroke={N} strokeWidth={2} strokeLinejoin="round">
              <path d="M-19 7 V-11 Q-19 -14 -16 -14 H7 Q12 -14 15 -6 L19 -3 V7 Z" fill="#fff" />
              <path d="M-19 0 H19 V7 H-19 Z" fill="#D79BEA" />
              <path d="M6 -10 Q10 -10 12 -4 H6 Z M-3 -10 H3 V-4 H-3 Z M-14 -10 H-7 V-4 H-14 Z" fill="#8FD3F4" strokeWidth={1.4} />
              <circle cx={-10} cy={8} r={5} fill="#4A5270" />
              <circle cx={10} cy={8} r={5} fill="#4A5270" />
            </g>
          </svg>
          <div className="grid gap-1.5" aria-live="polite">
            <p className={`min-h-6 text-center font-semibold ${g.bad ? "text-[#C22F1D]" : ""}`}>{g.msg}</p>
            {g.teams.filter((t) => t.mark && t.state === "wait").map((t) => (
              <p key={t.id} className="rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-1.5">
                <b>전화 · {t.name}</b> “{t.mark} 앞에 있어요!”
              </p>
            ))}
          </div>
        </Board>
      )}
      {phase === "end" && (
        <>
          <Result tone={safe === 6 ? "good" : safe >= 4 ? "info" : "bad"} title={safe === 6 ? "여섯 팀 모두 안전해요" : !safe ? "아무도 데려오지 못했어요" : `${safe}팀을 데려왔어요`}>{safe === 6 ? "한국 가족에게 소식을 전했어요" : "남은 사람들은 이 나라 구조대가 데려갔어요"}</Result>
          <Callout title="실제로는 이래요">해외에서 큰 재난이 나면 우리 국민이 안전한지 확인하고 대피를 도와요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>본국에 보고하기</Btn>
        </>
      )}
    </div>
  );
}

const Streets = memo(function Streets() {
  return (
    <g>
      {Array.from({ length: (C - 1) * (R - 1) }, (_, i) => {
        const x = PAD + (i % (C - 1)) * GAP;
        const y = PAD + Math.floor(i / (C - 1)) * GAP;
        return (
          <g key={i} fill={["#4A5A8C", "#53649A", "#445283"][(i * 7) % 3]}>
            <rect x={x + 13} y={y + 13} width={GAP - 26} height={GAP - 26} rx={5} />
            <path d={`M${x + 20} ${y + 22} h5 v5 h-5 z M${x + 34} ${y + 32} h5 v5 h-5 z`} fill="#FFE38A" opacity={i % 2 ? 0.9 : 0.35} />
          </g>
        );
      })}
      {edges.map((e) => {
        const [a, b] = e.split("-").map(Number);
        return <path key={e} d={`M${xy(a).join(" ")} L${xy(b).join(" ")}`} stroke="#A9B5D6" strokeWidth={15} strokeLinecap="round" />;
      })}
    </g>
  );
});

const Embassy = memo(function Embassy() {
  const [x, y] = xy(HOME);
  return (
    <g transform={`translate(${x - 4} ${y})`} stroke={N} strokeWidth={2} strokeLinejoin="round">
      <path d="M-20 16 V-6 L0 -20 L20 -6 V16 Z" fill="#FFF3B8" />
      <path d="M-13 16 V0 M-5 16 V0 M5 16 V0 M13 16 V0 M-20 -4 H20" />
      <text y={31} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff" stroke={N} strokeWidth={3} paintOrder="stroke">대사관</text>
    </g>
  );
});

const Sign = memo(function Sign({ name, at }: { name: string; at: number }) {
  const [x, y] = xy(at);
  return (
    <g transform={`translate(${x} ${y})`} stroke={N} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
      <circle r={16} fill="#8ADBA9" />
      {name === "시계탑" && <><path d="M-6 11 V-8 L0 -14 L6 -8 V11 Z" fill="#fff" /><circle cy={-3} r={4} fill="#FFE38A" /><path d="M0 -5 V-3 H2" /></>}
      {name === "분수" && <><path d="M-10 5 H10 L7 11 H-7 Z" fill="#fff" /><path d="M0 5 V-6 M0 -6 Q-8 -10 -8 0 M0 -6 Q8 -10 8 0" fill="none" stroke="#1F5BD8" strokeWidth={2.4} /></>}
      {name === "극장" && <><path d="M-8 -9 H8 V0 Q8 9 0 10 Q-8 9 -8 0 Z" fill="#fff" /><path d="M-4 -3 h1 M3 -3 h1 M-4 3 Q0 7 4 3" fill="none" /></>}
      {name === "시장" && <><path d="M-9 -2 H9 V10 H-9 Z" fill="#fff" /><path d="M-11 -2 L-8 -10 H8 L11 -2 Z" fill="#FF6B57" /></>}
      <text y={29} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff" strokeWidth={3} paintOrder="stroke">{name}</text>
    </g>
  );
});
