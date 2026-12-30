import { useMemo, useRef, useState } from "react";
import { pick } from "../types";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { describe, Guide, HATS, Person, PersonG, sameLook, StartCard, TimeBar, todayOf, TOPS, useFrame, type Look } from "./Parts";

const W = 400;
const H = 200;
const PER_SCREEN = 15;
const SCREENS = [
  { name: "시장 입구", bg: "market" },
  { name: "뒷골목", bg: "alley" },
  { name: "버스정류장", bg: "bus" },
] as const;

type Walker = { id: number; x: number; y: number; v: number; look: Look; sus: boolean; mark?: "ok" | "no"; markT: number };

const randLook = (): Look => ({ hat: pick(HATS).v, top: pick(TOPS).v, bag: Math.random() < 0.5 });
const nearLook = (s: Look): Look => {
  const which = Math.floor(Math.random() * 3);
  const l = { ...s };
  if (which === 0) l.hat = pick(HATS.filter((h) => h.v !== s.hat)).v;
  else if (which === 1) l.top = pick(TOPS.filter((t) => t.v !== s.top)).v;
  else l.bag = !s.bag;
  return l;
};

function makeCrowd(sus: Look, n: number, seq: { n: number }): Walker[] {
  const out: Walker[] = [];
  const add = (look: Look, isSus: boolean, fromEdge: boolean) => {
    const y = 128 + Math.random() * 60;
    const dir = Math.random() < 0.5 ? 1 : -1;
    const x = fromEdge ? (dir === 1 ? -30 - Math.random() * 40 : W + 30 + Math.random() * 40) : Math.random() * W;
    out.push({ id: seq.n++, x, y, v: dir * (26 + Math.random() * 22), look, sus: isSus, markT: 0 });
  };
  add(sus, true, true);
  add(nearLook(sus), false, false);
  add(nearLook(sus), false, false);
  for (let i = 3; i < n; i++) {
    let l = randLook();
    while (sameLook(l, sus)) l = randLook();
    add(l, false, i % 3 === 0);
  }
  return out;
}

/** CCTV 화면 3개에서 인상착의가 같은 사람을 차례로 찾는다 */
export default function Cctv({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const sus = useMemo<Look>(() => randLook(), []);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    screen: 0,
    t: 0,
    people: [] as Walker[],
    seq: { n: 1 },
    found: 0,
    wrong: 0,
    wait: 0, // 다음 화면으로 넘어가기 전 멈춤
    msg: "",
    tapped: false,
  }).current;
  if (!g.people.length) g.people = makeCrowd(sus, day.crowd, g.seq);

  const nextScreen = () => {
    g.screen++;
    g.t = 0;
    g.msg = "";
    if (g.screen >= SCREENS.length) return finish();
    g.people = makeCrowd(sus, day.crowd + g.screen, g.seq);
  };

  const finish = () => {
    setPhase("end");
    const { found, wrong } = g;
    const perf = found === 3 ? (wrong <= 1 ? 15 : 10) : found === 2 ? 6 : -4;
    change({ perf: perf - (wrong > 3 ? 2 : 0), hp: -2 - Math.ceil(day.hp / 2), stress: found === 3 ? 2 : 5 });
    if (found === 3) note("good", "CCTV로 소매치기를 쫓아 잡았어요.");
    else note("bad", "소매치기를 화면에서 놓쳤어요.");
    note("hard", "화면 수십 개를 몇 시간씩 봤어요.");
  };

  useFrame(phase === "run", (dt) => {
    if (g.wait > 0) {
      g.wait -= dt;
      if (g.wait <= 0) nextScreen();
      draw((n) => n + 1);
      return;
    }
    g.t += dt;
    for (const p of g.people) {
      p.x += p.v * dt;
      if (p.v > 0 && p.x > W + 40) {
        p.x = -40;
        p.y = 128 + Math.random() * 60;
      } else if (p.v < 0 && p.x < -40) {
        p.x = W + 40;
        p.y = 128 + Math.random() * 60;
      }
      p.markT = Math.max(0, p.markT - dt);
    }
    if (g.t >= PER_SCREEN) {
      g.msg = "놓쳤어요";
      g.wait = 1.3;
    }
    draw((n) => n + 1);
  });

  const tap = (p: Walker) => {
    if (phase !== "run" || g.wait > 0) return;
    g.tapped = true;
    if (p.sus) {
      p.mark = "ok";
      p.markT = 9;
      g.found++;
      g.msg = "찾았어요";
      g.wait = 1.3;
    } else {
      p.mark = "no";
      p.markT = 0.7;
      g.wrong++;
      g.t += 3;
      change({ stress: 1 });
    }
    draw((n) => n + 1);
  };

  const sc = SCREENS[Math.min(g.screen, SCREENS.length - 1)];
  const people = [...g.people].sort((a, b) => a.y - b.y);

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.found === 3 ? "good" : g.found === 2 ? "info" : "bad"} title={`찾은 화면 ${g.found}/3 · 잘못 짚음 ${g.wrong}`} emoji="📹">
          {g.found === 3 ? "정류장에서 붙잡았어요" : "놓쳤어요, 수배 전단을 돌려요"}
        </Result>
        <Callout title="실제로는">범인이 옷을 바꾸거나 사각지대로 들어가면 처음부터 다시 봐요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={phase === "ready" ? "화면 3개에서 같은 사람 찾기" : `찾은 화면 ${g.found} / 3`} />
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3 rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2 shadow-[3px_3px_0_#1B2559]">
          <Person look={sus} size={40} />
          <div className="min-w-0">
            <p className="text-xs font-bold text-[#1B2559]/60">피해자가 말한 사람</p>
            <ul className="mt-0.5 flex flex-wrap gap-1.5 text-sm font-bold">
              {describe(sus)
                .split(" · ")
                .map((s) => (
                  <li key={s} className="rounded-md border border-[#1B2559] bg-[#E2E9FF] px-2 py-0.5">
                    {s}
                  </li>
                ))}
            </ul>
          </div>
        </div>
        <div className="flex min-w-0 flex-col gap-2">
          <div className="relative mx-auto w-full max-w-[600px] overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#1B2559] shadow-[3px_3px_0_#1B2559]">
            <svg viewBox={`0 0 ${W} ${H}`} className="block w-full touch-none select-none" role="img" aria-label={`CCTV ${g.screen + 1} ${sc.name}`}>
              <Backdrop kind={sc.bg} />
              {people.map((p) => {
                const h = 46 + ((p.y - 128) / 60) * 22;
                return (
                  <g key={p.id} onPointerDown={() => tap(p)} className="cursor-pointer" role="button" aria-label={p.sus ? "용의자" : "행인"}>
                    <rect x={p.x - 16} y={p.y - h - 4} width={32} height={h + 8} fill="transparent" />
                    <PersonG x={p.x} y={p.y} look={p.look} h={h} step={p.x / 6} flip={p.v < 0} />
                    {p.mark === "ok" && p.markT > 0 && <circle cx={p.x} cy={p.y - h / 2} r={h / 2 + 6} fill="none" stroke="#1E8E55" strokeWidth={3} />}
                    {p.mark === "no" && p.markT > 0 && (
                      <text x={p.x} y={p.y - h - 6} fontSize={16} fontWeight="bold" fill="#E0412E" textAnchor="middle">
                        아니에요
                      </text>
                    )}
                  </g>
                );
              })}
              <rect x={0} y={0} width={W} height={18} fill="#1B2559" opacity={0.75} />
              <circle cx={10} cy={9} r={4} fill="#E0412E" opacity={phase === "run" && Math.floor(g.t * 2) % 2 === 0 ? 1 : 0.3} />
              <text x={20} y={13} fontSize={10} fontWeight="bold" fill="#fff">
                CCTV {Math.min(g.screen + 1, 3)} · {sc.name}
              </text>
              <text x={W - 8} y={13} fontSize={10} fill="#fff" textAnchor="end" className="tabular-nums">
                10:{String(31 + g.screen * 4).padStart(2, "0")}:{String(Math.floor(g.t) % 60).padStart(2, "0")}
              </text>
              {g.msg && (
                <g>
                  <rect x={120} y={82} width={160} height={36} rx={10} fill={g.msg === "찾았어요" ? "#1E8E55" : "#E0412E"} />
                  <text x={200} y={106} fontSize={16} fontWeight="bold" fill="#fff" textAnchor="middle">
                    {g.msg}
                  </text>
                </g>
              )}
            </svg>
          </div>
          {phase === "run" && <TimeBar left={PER_SCREEN - g.t} total={PER_SCREEN} />}
          {phase === "run" && <p className={`text-center text-sm font-semibold ${g.tapped ? "invisible" : ""}`}>같은 사람을 누르세요</p>}
        </div>
      </div>
      {phase === "ready" && (
        <StartCard day={day} label="CCTV 켜기" onStart={() => setPhase("run")}>
          지갑을 훔쳐 달아난 사람을 화면 3개에서 찾아요
        </StartCard>
      )}
    </div>
  );
}

function Backdrop({ kind }: { kind: (typeof SCREENS)[number]["bg"] }) {
  return (
    <g>
      <rect x={0} y={0} width={W} height={H} fill="#8E97AD" />
      <rect x={0} y={120} width={W} height={H - 120} fill="#B7BECF" />
      <line x1={0} y1={120} x2={W} y2={120} stroke="#1B2559" strokeWidth={1} opacity={0.4} />
      {kind === "market" &&
        [20, 150, 280].map((x, i) => (
          <g key={x}>
            <rect x={x} y={70} width={100} height={50} fill="#D9A36B" stroke="#1B2559" strokeWidth={1} />
            <path d={`M${x - 6} 70 L${x + 106} 70 L${x + 100} 50 L${x} 50 Z`} fill={["#E0412E", "#3A7BFF", "#1E8E55"][i]} stroke="#1B2559" strokeWidth={1} />
            {[0, 1, 2, 3, 4].map((k) => (
              <rect key={k} x={x + k * 20} y={50} width={10} height={20} fill="#F4F6FB" opacity={0.6} />
            ))}
            <rect x={x + 8} y={96} width={84} height={16} fill="#FFB454" opacity={0.8} />
          </g>
        ))}
      {kind === "alley" && (
        <g>
          <rect x={0} y={0} width={W} height={120} fill="#6B7390" />
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={i * 42} y={0} width={40} height={120} fill={i % 2 ? "#737C9A" : "#6B7390"} />
          ))}
          <rect x={60} y={60} width={26} height={60} fill="#2B2F3A" />
          <rect x={300} y={85} width={30} height={35} rx={3} fill="#1E8E55" stroke="#1B2559" strokeWidth={1} />
          <rect x={335} y={90} width={26} height={30} rx={3} fill="#1E8E55" stroke="#1B2559" strokeWidth={1} />
          <rect x={160} y={30} width={60} height={40} fill="#F7E3C0" stroke="#1B2559" strokeWidth={1} />
          <text x={190} y={55} fontSize={11} fontWeight="bold" fill="#1B2559" textAnchor="middle">
            세탁
          </text>
        </g>
      )}
      {kind === "bus" && (
        <g>
          <rect x={0} y={0} width={W} height={120} fill="#7F8AA8" />
          <rect x={110} y={40} width={180} height={6} fill="#1B2559" />
          <rect x={116} y={46} width={6} height={74} fill="#1B2559" />
          <rect x={278} y={46} width={6} height={74} fill="#1B2559" />
          <rect x={122} y={46} width={156} height={50} fill="#DDF3FF" opacity={0.6} stroke="#1B2559" strokeWidth={1} />
          <rect x={130} y={96} width={140} height={10} fill="#8A5A3C" stroke="#1B2559" strokeWidth={1} />
          <rect x={330} y={30} width={14} height={90} fill="#1B2559" />
          <rect x={322} y={30} width={30} height={22} rx={3} fill="#3A7BFF" stroke="#1B2559" strokeWidth={1} />
          <text x={337} y={45} fontSize={9} fontWeight="bold" fill="#fff" textAnchor="middle">
            버스
          </text>
        </g>
      )}
    </g>
  );
}
