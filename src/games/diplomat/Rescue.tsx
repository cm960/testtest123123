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
const LIMIT = 55;
/** 물이 차기 전에 깜빡이는 시간(초) */
const WARN = 3;
/** 한 칸 가는 데 걸리는 시간(초) */
const CAR = 0.32;
const CREW = 0.5;
/** 연락 없는 팀에 먼저 걸 때 신호 가는 시간(초) */
const DIAL = 2.2;
/** 1초에 들리는 글자 수 */
const CPS = 11;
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
type Team = { id: number; name: string; at: number; clue: string; ringAt: number; dial: number; got: number; pin: number | null; miss: number[]; state: "wait" | "sent" | "in" | "safe" };
type Van = { kind: "car" | "crew"; home: number; at: number; to: number; k: number; step: number; path: number[]; goal: number | null; job: number | null; load: number | null; side: number };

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
    const rings = shuffle([0.5, 3, 7, 12, 18, Infinity]);
    const names = shuffle(who);
    const teams = got.map((o, i): Team => ({ id: i, name: names[i], at: o.at, clue: o.clue, ringAt: rings[i], dial: 0, got: 0, pin: null, miss: [], state: "wait" }));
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
      { kind: "car", home: HOME, at: HOME, to: HOME, k: 0, step: CAR, path: [], goal: null, job: null, load: null, side: -1 },
      { kind: "crew", home: BASE, at: BASE, to: BASE, k: 0, step: CREW, path: [], goal: null, job: null, load: null, side: 1 },
    ] as Van[],
    sel: null as number | null,
    hold: null as number | null,
    cur: null as number | null,
    tut: 0,
    hinted: false,
    over: false,
    msg: "울리는 전화를 꾹 눌러 들어요",
    bad: false,
  }).current;
  const wet = (n: number) => g.t >= set.floodAt[n];
  const idle = (v: Van) => v.at === v.home && v.at === v.to && !v.path.length;
  const say = (text: string, bad = false) => {
    g.msg = text;
    g.bad = bad;
  };
  const saved = () => g.teams.filter((t) => t.state === "in" || t.state === "safe").length;

  const pinAt = (n: number) => {
    const t = g.sel === null ? null : g.teams[g.sel];
    if (n % C === 0 || n === HOME) return;
    if (!t || t.state !== "wait") return;
    if (!t.got) return say("먼저 전화를 들어요", true);
    t.pin = n;
    if (g.tut < 2) {
      g.tut = 2;
      say("차나 구조대를 보내요");
    }
  };
  const send = (v: Van) => {
    const t = g.sel === null ? null : g.teams[g.sel];
    if (!t || t.state !== "wait" || t.pin === null || !idle(v)) return;
    const path = v.kind === "car" ? (wet(t.pin) ? null : route(v.home, t.pin, (n) => !wet(n))) : route(v.home, t.pin, () => true);
    if (!path) return say("물에 잠긴 곳은 차가 못 가요", true);
    v.path = path;
    v.goal = t.pin;
    v.job = t.id;
    t.state = "sent";
    say(v.kind === "car" ? "대사관 차가 출발했어요" : "구조대가 출발했어요");
  };
  const turn = (v: Van) => {
    const asked = v.job === null ? null : g.teams[v.job];
    if (asked?.state === "sent") asked.state = "wait";
    v.goal = v.job = null;
    v.path = route(v.at, v.home, () => true) ?? [];
    return asked;
  };
  const reach = (v: Van) => {
    const here = v.at;
    const found = g.teams.find((q) => q.at === here && (q.state === "wait" || q.state === "sent"));
    const asked = turn(v);
    if (found) {
      found.state = "in";
      v.load = found.id;
      say(found === asked ? `${found.name}, 태웠어요` : `거기엔 ${josa(found.name, "이", "가")} 있었어요`);
    } else say("거기엔 아무도 없었어요", true);
    if (asked && asked !== found && asked.state === "wait") {
      asked.pin = null;
      asked.miss.push(here);
    }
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
    const h = g.hold === null ? null : g.teams[g.hold];
    if (h && h.state === "wait" && h.got < h.clue.length) {
      if (g.t < h.ringAt && h.dial < DIAL) h.dial += dt;
      else {
        h.got = Math.min(h.clue.length, h.got + dt * CPS);
        if (h.got >= h.clue.length && g.tut < 1) {
          g.tut = 1;
          say("지도에서 그 자리를 눌러요");
        }
      }
    }
    if (!g.hinted && g.t > 22 && g.teams.some((t) => t.ringAt === Infinity && !t.dial)) {
      g.hinted = true;
      say("명단에 연락 없는 팀이 있어요. 꾹 눌러 전화해요");
    }
    for (const v of g.vans) {
      if (v.at === v.to && v.path.length) {
        const n = v.path[0];
        if (v.kind === "car" && v.goal !== null && wet(n)) {
          turn(v);
          say("길이 잠겨 차가 돌아와요", true);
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
            const t = g.teams[v.load];
            t.state = "safe";
            v.load = null;
            say(`${t.name}, 안전해요`);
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

  const sel = g.sel === null ? null : g.teams[g.sel];
  const label = (t: Team) =>
    t.state === "safe" ? "안전" : t.state === "in" ? "오는 중" : t.state === "sent" ? "가는 중" : t.pin !== null ? "위치 찍음" : t.got >= t.clue.length ? "들음" : t.got ? "듣다 끊김" : t.dial ? "신호 가는 중" : g.t >= t.ringAt ? "전화 옴" : "연락 없음";
  const heard = (t: Team) => (t.got ? `“${t.clue.slice(0, Math.floor(t.got))}${t.got < t.clue.length ? "…" : ""}”` : t.dial ? "신호 가는 중" : g.t >= t.ringAt ? "전화가 울려요" : "아직 연락이 없어요");
  const [car, crew] = g.vans;
  const can = (v: Van) => !!sel && sel.state === "wait" && sel.pin !== null && idle(v);
  const n = saved();

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="물이 차오르기 전에 여섯 팀을 찾아 데려와요." />
      {phase === "ready" && (
        <>
          <Callout title="밤 11시, 강이 넘쳤어요">대사관 차는 물에 잠긴 곳에 못 가요.</Callout>
          <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>상황실 열기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <TimeBar left={LIMIT - g.t} total={LIMIT} />
          <svg
            viewBox={`0 0 ${W} ${H}`}
            tabIndex={0}
            role="application"
            aria-label="물이 차오르는 도시 지도. 눌러서 고른 팀의 위치를 찍어요"
            data-sim={JSON.stringify({ t: g.t, sel: g.sel, car: idle(car), crew: idle(crew), wet: set.floodAt.map((_, i) => i).filter(wet), teams: g.teams.map((t) => ({ id: t.id, at: t.at, state: t.state, got: t.got, len: t.clue.length, pin: t.pin, ring: g.t >= t.ringAt })) })}
            className="w-full cursor-pointer touch-none select-none rounded-3xl border-2 border-[#1B2559] bg-[#33406B] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
            onPointerDown={(e) => {
              const b = e.currentTarget.getBoundingClientRect();
              const c = Math.floor((((e.clientX - b.left) / b.width) * W - PAD) / S);
              const r = Math.floor((((e.clientY - b.top) / b.height) * H - PAD) / S);
              if (c >= 0 && c < C && r >= 0 && r < R) pinAt(r * C + c);
            }}
            onKeyDown={(e) => {
              const [dx, dy] = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key] ?? [0, 0];
              const at = g.cur ?? HOME - 1;
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                return pinAt(at);
              }
              if (!dx && !dy) return;
              e.preventDefault();
              const c = (at % C) + dx;
              const r = Math.floor(at / C) + dy;
              if (c >= 1 && c < C && r >= 0 && r < R) g.cur = r * C + c;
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
            {g.teams.flatMap((t) =>
              t.state === "wait"
                ? t.miss.map((m) => {
                    const [x, y] = xy(m);
                    return <path key={`${t.id}-${m}`} d={`M${x - 6} ${y - 6} l12 12 m0 -12 l-12 12`} stroke="#FFB4A8" strokeWidth={3} strokeLinecap="round" />;
                  })
                : [],
            )}
            {g.teams.map((t) => {
              if (t.pin === null || (t.state !== "wait" && t.state !== "sent")) return null;
              const [x, y] = xy(t.pin);
              return (
                <g key={t.id} transform={`translate(${x} ${y})`}>
                  <circle r={14} fill={t.id === g.sel ? "#FFC93C" : "#fff"} stroke={N} strokeWidth={2} />
                  <text y={6} textAnchor="middle" fontSize={16} fontWeight={800} fill={N}>{t.id + 1}</text>
                </g>
              );
            })}
            {g.cur !== null && <rect x={xy(g.cur)[0] - S / 2 + 2} y={xy(g.cur)[1] - S / 2 + 2} width={S - 4} height={S - 4} rx={6} fill="none" stroke="#FFC93C" strokeWidth={3} />}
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
          <p aria-live="polite" className={`min-h-6 text-center font-semibold ${g.bad ? "text-[#C22F1D]" : ""}`}>{g.msg}</p>
          <p className="min-h-[3.6rem] rounded-2xl border-2 border-[#1B2559] bg-white px-4 py-1.5 leading-snug">
            {sel ? <><b>{sel.id + 1} · {sel.name}</b><br />{heard(sel)}</> : <span className="text-[#5A6486]">전화 내용이 여기 적혀요</span>}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {g.teams.map((t) => {
              const ringing = t.state === "wait" && !t.got && !t.dial && g.t >= t.ringAt;
              const over = t.state === "in" || t.state === "safe";
              const press = () => {
                g.sel = t.id;
                g.hold = t.id;
              };
              const lift = () => {
                if (g.hold === t.id) g.hold = null;
              };
              return (
                <button
                  key={t.id}
                  type="button"
                  data-team={t.id}
                  onPointerDown={(e) => {
                    try {
                      e.currentTarget.setPointerCapture(e.pointerId);
                    } catch {
                      // 붙잡지 못해도 누르기는 그대로 받는다
                    }
                    press();
                  }}
                  onPointerUp={lift}
                  onPointerCancel={lift}
                  onContextMenu={(e) => e.preventDefault()}
                  onKeyDown={(e) => (e.key === " " || e.key === "Enter") && press()}
                  onKeyUp={lift}
                  onBlur={lift}
                  style={ringing ? { transform: `translateX(${Math.sin(g.t * 38) * 2}px)` } : undefined}
                  className={`flex touch-none select-none items-center gap-2 rounded-2xl border-2 border-[#1B2559] px-2.5 py-1.5 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${t.id === g.sel ? "shadow-[0_0_0_3px_#FFC93C]" : ""} ${over ? "bg-[#1E8E55] text-white" : ringing ? "bg-[#FFC93C]" : "bg-white"}`}
                >
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full border-2 border-[#1B2559] font-bold ${over ? "bg-white text-[#1B2559]" : "bg-[#F5E6FA]"}`}>{t.id + 1}</span>
                  <span className="min-w-0 leading-tight">
                    <span className="block truncate font-semibold">{t.name}</span>
                    <span className="block text-sm opacity-80">{label(t)}</span>
                  </span>
                </button>
              );
            })}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Btn tone="primary" data-send="car" disabled={!can(car)} onClick={() => send(car)}>{idle(car) ? "대사관 차 보내기" : "차 · 나가 있음"}</Btn>
            <Btn tone="primary" data-send="crew" disabled={!can(crew)} onClick={() => send(crew)}>{idle(crew) ? "구조대 부탁하기" : "구조대 · 나가 있음"}</Btn>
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
