import { memo, useMemo, useRef, useState } from "react";
import { josa, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, TimeBar, todayOf, useFrame } from "./Parts";

const C = 7;
const R = 5;
const S = 48;
const PAD = 8;
const W = PAD * 2 + S * C;
const H = PAD * 2 + S * R;
const N = "#1B2559";
/** 대사관(오른쪽 끝)과 현지 구조대(강가) */
const HOME = 2 * C + 6;
const BASE = 4 * C;
const LIMIT = 50;
/** 물이 차기 전에 깜빡이는 시간(초) */
const WARN = 3;
/** 한 칸 가는 데 걸리는 시간(초) */
const CAR = 0.32;
const CREW = 0.5;
/** 1초에 들리는 글자 수 */
const CPS = 16;
const xy = (n: number) => [PAD + (n % C) * S + S / 2, PAD + Math.floor(n / C) * S + S / 2] as const;
const near = (n: number) => [n % C > 0 ? n - 1 : -1, n % C < C - 1 ? n + 1 : -1, n - C, n + C].filter((m) => m >= 0 && m < C * R);

/** ok인 칸만 밟아 가장 짧게 */
function route(from: number, to: number, ok: (n: number) => boolean): number[] | null {
  const back = new Map<number, number>([[from, from]]);
  const line = [from];
  for (const n of line) {
    if (n === to) break;
    for (const m of near(n)) if (!back.has(m) && (m === to || ok(m))) back.set(m, n), line.push(m);
  }
  if (!back.has(to)) return null;
  const out: number[] = [];
  for (let n = to; n !== from; n = back.get(n)!) out.unshift(n);
  return out;
}

const marks = ["시계탑", "분수", "극장", "시장"];
const who = ["가족 여행객", "유학생 둘", "할머니와 손자", "신혼부부", "출장 회사원", "배낭여행객"];
const steps: [number, number][] = [[-1, 0], [-2, 0], [1, 0], [2, 0], [0, -1], [0, 1], [0, -2], [0, 2], [-1, -1], [-1, 1], [1, -1], [1, 1], [-2, -1], [-2, 1]];
const count = (n: number) => (Math.abs(n) === 1 ? "한 칸" : "두 칸");
/** quiet=아직 전화 전, ring=울림, talk=통화 중, sent=데리러 가는 중, in=태움, safe=도착 */
type Team = { id: number; name: string; at: number; clue: string; got: number; pin: number | null; state: "quiet" | "ring" | "talk" | "sent" | "in" | "safe" };
type Van = { kind: "car" | "crew"; home: number; at: number; to: number; k: number; step: number; path: number[]; jobs: number[]; goal: number | null; job: number | null; load: number | null; side: number };

function build(flood: number) {
  for (;;) {
    const rows = shuffle([0, 1, 2, 3, 4]);
    const cols = [Math.random() < 0.5 ? 1 : 2, 3, 4, 5];
    const signs = shuffle(marks).map((name, i) => ({ name, at: rows[i] * C + cols[i] }));
    const taken = new Set([HOME, ...signs.map((s) => s.at)]);
    const all: { at: number; ref: string; hard: boolean; clue: string }[] = [];
    for (const ref of [...signs, { name: "대사관", at: HOME }])
      for (const [dx, dy] of steps) {
        const c = (ref.at % C) + dx;
        const r = Math.floor(ref.at / C) + dy;
        if (c < 1 || c >= C || r < 0 || r >= R || taken.has(r * C + c)) continue;
        const parts = [dx < 0 ? `강 쪽으로 ${count(dx)}` : dx > 0 ? `강 반대쪽으로 ${count(dx)}` : "", dy < 0 ? `북쪽으로 ${count(dy)}` : dy > 0 ? `남쪽으로 ${count(dy)}` : ""].filter(Boolean);
        all.push({ at: r * C + c, ref: ref.name, hard: parts.length > 1, clue: `${ref.name}에서 ${parts.join(", ")} 왔어요` });
      }
    const got: typeof all = [];
    for (const o of shuffle(all)) {
      if (got.length === 6) break;
      if (got.some((q) => q.at === o.at) || got.filter((q) => q.ref === o.ref).length >= 2 || (o.hard && got.filter((q) => q.hard).length >= 2)) continue;
      got.push(o);
    }
    if (got.length < 6 || !got.some((o) => o.hard) || got.filter((o) => o.at % C <= 2).length < 2 || got.filter((o) => o.at % C >= 4).length < 2) continue;
    // 쉬운 말부터 전화가 온다
    got.sort((a, b) => Number(a.hard) - Number(b.hard));
    const names = shuffle(who);
    const teams = got.map((o, i): Team => ({ id: i, name: names[i], at: o.at, clue: o.clue, got: 0, pin: null, state: "quiet" }));
    // 강에서 먼 줄일수록 늦게 잠긴다. 대사관 쪽 두 줄은 잠기지 않는다.
    const gap = flood * 3.6;
    const floodAt = Array.from({ length: C * R }, (_, n) => (n % C === 0 ? -1 : n % C > 4 ? Infinity : 7 + ((n % C) - 1) * gap + Math.random() * gap * 0.7));
    return { signs, teams, floodAt };
  }
}

export default function Rescue({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const set = useMemo(() => build(day.flood), [day]);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    t: 0,
    teams: set.teams,
    vans: [
      { kind: "car", home: HOME, at: HOME, to: HOME, k: 0, step: CAR, path: [], jobs: [], goal: null, job: null, load: null, side: -1 },
      { kind: "crew", home: BASE, at: BASE, to: BASE, k: 0, step: CREW, path: [], jobs: [], goal: null, job: null, load: null, side: 1 },
    ] as Van[],
    /** 걸려 올 전화 순서, 지금 전화, 다음 전화가 울릴 때 */
    line: set.teams.map((t) => t.id),
    cur: null as number | null,
    nextAt: 0.4,
    miss: [] as number[],
    cursor: null as number | null,
    taught: false,
    over: false,
    msg: "",
    bad: false,
  }).current;
  const [car, crew] = g.vans;
  const wet = (n: number) => g.t >= set.floodAt[n];
  const idle = (v: Van) => v.at === v.home && v.at === v.to && !v.path.length;
  const say = (text: string, bad = false) => {
    g.msg = text;
    g.bad = bad;
  };
  const saved = () => g.teams.filter((t) => t.state === "in" || t.state === "safe").length;
  const now = g.cur === null ? null : g.teams[g.cur];

  const answer = () => {
    if (now?.state !== "ring") return;
    now.state = "talk";
    if (!g.taught) say("들은 곳을 지도에서 눌러요");
  };
  const pinAt = (n: number) => {
    if (n % C === 0 || n === HOME || g.miss.includes(n)) return;
    if (!now) return;
    if (now.state === "ring") return say("전화를 먼저 받아요", true);
    g.taught = true;
    now.pin = n;
    now.state = "sent";
    (wet(n) ? crew : car).jobs.push(now.id);
    say(wet(n) ? "잠긴 곳이라 구조대가 가요" : "대사관 차가 가요");
    g.cur = null;
    g.nextAt = g.t + 0.5;
  };
  /** 다시 전화가 오게 줄 맨 앞에 세운다 */
  const again = (t: Team) => {
    t.pin = null;
    t.state = "quiet";
    g.line.unshift(t.id);
  };
  const turn = (v: Van) => {
    v.goal = v.job = null;
    v.path = route(v.at, v.home, () => true) ?? [];
  };
  const reach = (v: Van) => {
    const here = v.at;
    const asked = g.teams[v.job!];
    const found = g.teams.find((q) => q.at === here && q.state !== "in" && q.state !== "safe");
    turn(v);
    if (found) {
      if (found.id === g.cur) g.cur = null;
      g.line = g.line.filter((id) => id !== found.id);
      found.state = "in";
      v.load = found.id;
      say(found === asked ? `${found.name}, 태웠어요` : `거기엔 ${josa(found.name, "이", "가")} 있었어요`);
    } else {
      g.miss.push(here);
      say("거기엔 아무도 없었어요", true);
    }
    if (asked !== found && asked.state === "sent" && asked.pin === here) again(asked);
  };
  const end = () => {
    const n = saved();
    change({ perf: n * 4 - 11, hp: -7 - day.hp, stress: n >= 5 ? 5 : 11 });
    if (n === 6) note("good", "여섯 팀을 모두 찾아 데려왔어요.");
    else if (n >= 4) note("good", `우리 국민 ${n}팀을 찾아 데려왔어요.`);
    else note("bad", `여섯 팀 중 ${n}팀만 데려왔어요.`);
    note("hard", "한밤중 전화에 상황실을 열었어요.");
    setPhase("end");
  };

  useFrame(phase === "run", (dt) => {
    if (g.over) return;
    g.t += dt;
    if (g.cur === null && g.line.length && g.t >= g.nextAt) {
      g.cur = g.line.shift()!;
      g.teams[g.cur].state = "ring";
    }
    const talk = g.cur === null ? null : g.teams[g.cur];
    if (talk?.state === "talk") talk.got = Math.min(talk.clue.length, talk.got + dt * CPS);
    for (const v of g.vans) {
      if (idle(v) && v.jobs.length) {
        const t = g.teams[v.jobs.shift()!];
        if (t.state !== "sent" || t.pin === null) continue;
        const path = v.kind === "crew" ? route(v.home, t.pin, () => true) : wet(t.pin) ? null : route(v.home, t.pin, (n) => !wet(n));
        if (!path) {
          crew.jobs.push(t.id);
          say("길이 잠겨 구조대가 대신 가요", true);
          continue;
        }
        v.path = path;
        v.goal = t.pin;
        v.job = t.id;
      }
      if (v.at === v.to && v.path.length) {
        const n = v.path[0];
        if (v.kind === "car" && v.goal !== null && wet(n)) {
          crew.jobs.push(v.job!);
          turn(v);
          say("길이 잠겨 구조대가 대신 가요", true);
        } else {
          v.path.shift();
          v.to = n;
          v.k = 0;
          const dx = (n % C) - (v.at % C);
          if (dx) v.side = dx;
        }
      }
      if (v.at !== v.to) {
        v.k += dt / v.step;
        if (v.k >= 1) {
          v.at = v.to;
          v.k = 0;
          if (v.at === v.goal) reach(v);
          else if (v.at === v.home && v.load !== null) {
            g.teams[v.load].state = "safe";
            v.load = null;
          }
        }
      }
    }
    if (g.t >= LIMIT || g.teams.every((t) => t.state === "safe")) {
      g.over = true;
      return end();
    }
    draw((n) => n + 1);
  });

  const n = saved();
  const ringing = now?.state === "ring";

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="전화로 들은 곳을 지도에서 찾아 여섯 팀을 데려와요." />
      {phase === "ready" && (
        <>
          <Callout title="밤 11시, 강이 넘쳤어요">물에 잠긴 곳은 구조대가 가서 오래 걸려요.</Callout>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>상황실 열기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <TimeBar left={LIMIT - g.t} total={LIMIT} />
          <div
            className={`flex min-h-[5.5rem] items-center gap-3 rounded-2xl border-2 border-[#1B2559] px-4 py-2.5 shadow-[3px_3px_0_#1B2559] ${ringing ? "bg-[#FFC93C]" : "bg-white"}`}
            style={ringing ? { transform: `translateX(${Math.sin(g.t * 38) * 2}px)` } : undefined}
          >
            {now ? (
              <>
                <div className="min-w-0 flex-1 leading-snug">
                  <p className="text-sm font-semibold opacity-80">{now.name}</p>
                  <p className="text-lg font-semibold">{ringing ? "전화가 왔어요" : `“${now.clue.slice(0, Math.floor(now.got))}”`}</p>
                </div>
                {ringing && <Btn tone="primary" data-answer className="shrink-0" onClick={answer}>전화 받기</Btn>}
              </>
            ) : (
              <p className="flex-1 text-center font-semibold text-[#5A6486]">{g.line.length ? "다음 전화 연결 중" : "차가 돌아오고 있어요"}</p>
            )}
          </div>
          <svg
            viewBox={`0 0 ${W} ${H}`}
            tabIndex={0}
            role="application"
            aria-label="물이 차오르는 도시 지도. 전화로 들은 칸을 눌러요"
            data-sim={JSON.stringify({ t: g.t, state: now?.state ?? null, at: now?.at ?? null, saved: n, wet: set.floodAt.map((_, i) => i).filter(wet) })}
            className="w-full cursor-pointer touch-none select-none rounded-3xl border-2 border-[#1B2559] bg-[#33406B] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
            onPointerDown={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              const c = Math.floor((((e.clientX - b.left) / b.width) * W - PAD) / S);
              const r = Math.floor((((e.clientY - b.top) / b.height) * H - PAD) / S);
              if (c >= 0 && c < C && r >= 0 && r < R) pinAt(r * C + c);
            }}
            onKeyDown={(e) => {
              const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
              const at = g.cursor ?? HOME - 1;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                return pinAt(at);
              }
              if (!dx && !dy) return;
              e.preventDefault();
              const c = (at % C) + dx;
              const r = Math.floor(at / C) + dy;
              if (c >= 1 && c < C && r >= 0 && r < R) g.cursor = r * C + c;
            }}
          >
            <Town />
            {set.floodAt.map((at, i) => {
              if (i % C === 0 || g.t < at - WARN) return null;
              const [x, y] = xy(i);
              return <rect key={i} x={x - S / 2 + 1} y={y - S / 2 + 1} width={S - 2} height={S - 2} rx={6} fill="#3FA9F5" opacity={g.t >= at ? 0.82 : 0.25 + 0.25 * Math.sin(g.t * 9)} />;
            })}
            {set.signs.map((s) => <Sign key={s.name} name={s.name} at={s.at} />)}
            <Embassy />
            <Station />
            {g.miss.map((m) => {
              const [x, y] = xy(m);
              return <path key={m} d={`M${x - 7} ${y - 7} l14 14 m0 -14 l-14 14`} stroke="#FF8A7A" strokeWidth={3.4} strokeLinecap="round" />;
            })}
            {g.teams.map((t) => {
              if (t.pin === null || t.state !== "sent") return null;
              const [x, y] = xy(t.pin);
              return (
                <g key={t.id} transform={`translate(${x} ${y})`} stroke={N} strokeWidth={2}>
                  <circle r={14} fill="#fff" />
                  <path d="M-7 8 q0 -9 7 -9 q7 0 7 9 z" fill="#D79BEA" />
                  <circle cy={-4} r={4.5} fill="#F6CDA8" />
                </g>
              );
            })}
            {g.cursor !== null && <rect x={xy(g.cursor)[0] - S / 2 + 2} y={xy(g.cursor)[1] - S / 2 + 2} width={S - 4} height={S - 4} rx={6} fill="none" stroke="#FFC93C" strokeWidth={3} />}
            {g.vans.map((v) => {
              const [ax, ay] = xy(v.at);
              const [bx, by] = xy(v.to);
              return (
                <g key={v.kind} transform={`translate(${ax + (bx - ax) * v.k} ${ay + (by - ay) * v.k}) scale(${v.side * 0.8} 0.8)`} stroke={N} strokeWidth={2} strokeLinejoin="round" opacity={idle(v) ? 0 : 1}>
                  <path d="M-19 7 V-11 Q-19 -14 -16 -14 H7 Q12 -14 15 -6 L19 -3 V7 Z" fill="#fff" />
                  <path d="M-19 0 H19 V7 H-19 Z" fill={v.kind === "car" ? "#D79BEA" : "#FF9F45"} />
                  <path d="M6 -10 Q10 -10 12 -4 H6 Z M-3 -10 H3 V-4 H-3 Z M-14 -10 H-7 V-4 H-14 Z" fill={v.load === null ? "#8FD3F4" : "#FFE38A"} strokeWidth={1.4} />
                  {v.kind === "crew" && <path d="M-8 -14 v-4 h6 v4" fill="#E0412E" strokeWidth={1.6} />}
                  <circle cx={-10} cy={8} r={5} fill="#4A5270" />
                  <circle cx={10} cy={8} r={5} fill="#4A5270" />
                </g>
              );
            })}
          </svg>
          <div className="flex items-center justify-between gap-3 font-semibold">
            <p aria-live="polite" className={`min-h-6 ${g.bad ? "text-[#C22F1D]" : ""}`}>{g.msg}</p>
            <span className="shrink-0 tabular-nums">구조 {n}/6</span>
          </div>
        </Board>
      )}
      {phase === "end" && (
        <>
          <Result tone={n === 6 ? "good" : n >= 4 ? "info" : "bad"} title={n === 6 ? "여섯 팀 모두 안전해요" : !n ? "아무도 데려오지 못했어요" : `${n}팀을 데려왔어요`}>{n === 6 ? "한국 가족에게 소식을 전했어요" : "남은 팀은 아침에야 구조됐어요"}</Result>
          <Callout title="실제로는 이래요">큰 재난이 나면 대사관은 우리 국민의 위치를 확인하고 현지 구조대와 함께 대피를 도와요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>본국에 보고하기</Btn>
        </>
      )}
    </div>
  );
}

const Town = memo(function Town() {
  return (
    <g>
      <rect x={PAD} y={PAD} width={S} height={S * R} rx={8} fill="#3FA9F5" />
      {Array.from({ length: R * 2 }, (_, i) => <path key={i} d={`M${PAD + 9} ${PAD + 14 + i * 24} q7 -6 14 0 t14 0`} fill="none" stroke="#BEE3FB" strokeWidth={2} strokeLinecap="round" opacity={0.7} />)}
      {Array.from({ length: C * R }, (_, i) => {
        if (i % C === 0) return null;
        const [x, y] = xy(i);
        return (
          <g key={i}>
            <rect x={x - S / 2 + 3} y={y - S / 2 + 3} width={S - 6} height={S - 6} rx={5} fill={["#4A5A8C", "#53649A", "#445283"][(i * 7) % 3]} />
            <path d={`M${x - 13} ${y - 12} h5 v5 h-5 z M${x + 7} ${y + 6} h5 v5 h-5 z`} fill="#FFE38A" opacity={i % 2 ? 0.8 : 0.3} />
          </g>
        );
      })}
      <g transform={`translate(${PAD + S / 2} ${PAD + 22})`} stroke={N} strokeLinejoin="round">
        <path d="M0 -14 L7 0 H-7 Z" fill="#fff" strokeWidth={2} />
        <text y={15} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff" strokeWidth={3} paintOrder="stroke">북</text>
      </g>
      <g transform={`translate(${PAD + S / 2} ${PAD + S * 3 + 20})`} stroke={N} strokeLinejoin="round">
        <text y={-6} textAnchor="middle" fontSize={12} fontWeight={800} fill="#fff" strokeWidth={3} paintOrder="stroke">남</text>
        <path d="M0 14 L7 0 H-7 Z" fill="#fff" strokeWidth={2} />
      </g>
    </g>
  );
});

const Embassy = memo(function Embassy() {
  const [x, y] = xy(HOME);
  return (
    <g transform={`translate(${x} ${y - 5}) scale(0.8)`} stroke={N} strokeWidth={2.4} strokeLinejoin="round">
      <path d="M-20 16 V-6 L0 -20 L20 -6 V16 Z" fill="#FFF3B8" />
      <path d="M-13 16 V0 M-5 16 V0 M5 16 V0 M13 16 V0 M-20 -4 H20" />
      <text y={33} textAnchor="middle" fontSize={14} fontWeight={800} fill="#fff" stroke={N} strokeWidth={3.6} paintOrder="stroke">대사관</text>
    </g>
  );
});

const Station = memo(function Station() {
  const [x, y] = xy(BASE);
  return (
    <g transform={`translate(${x} ${y - 5})`} stroke={N} strokeWidth={2} strokeLinejoin="round">
      <circle r={13} fill="#FF9F45" />
      <path d="M-2.5 -8 h5 v5.5 h5.5 v5 h-5.5 v5.5 h-5 v-5.5 h-5.5 v-5 h5.5 z" fill="#fff" strokeWidth={1.6} />
      <text y={26} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff" strokeWidth={3} paintOrder="stroke">구조대</text>
    </g>
  );
});

const Sign = memo(function Sign({ name, at }: { name: string; at: number }) {
  const [x, y] = xy(at);
  return (
    <g transform={`translate(${x} ${y - 5})`} stroke={N} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round">
      <g transform="scale(0.82)">
        <circle r={16} fill="#8ADBA9" />
        {name === "시계탑" && <><path d="M-6 11 V-8 L0 -14 L6 -8 V11 Z" fill="#fff" /><circle cy={-3} r={4} fill="#FFE38A" /><path d="M0 -5 V-3 H2" /></>}
        {name === "분수" && <><path d="M-10 5 H10 L7 11 H-7 Z" fill="#fff" /><path d="M0 5 V-6 M0 -6 Q-8 -10 -8 0 M0 -6 Q8 -10 8 0" fill="none" stroke="#1F5BD8" strokeWidth={2.4} /></>}
        {name === "극장" && <><path d="M-8 -9 H8 V0 Q8 9 0 10 Q-8 9 -8 0 Z" fill="#fff" /><path d="M-4 -3 h1 M3 -3 h1 M-4 3 Q0 7 4 3" fill="none" /></>}
        {name === "시장" && <><path d="M-9 -2 H9 V10 H-9 Z" fill="#fff" /><path d="M-11 -2 L-8 -10 H8 L11 -2 Z" fill="#FF6B57" /></>}
      </g>
      <text y={26} textAnchor="middle" fontSize={11} fontWeight={800} fill="#fff" strokeWidth={3} paintOrder="stroke">{name}</text>
    </g>
  );
});
