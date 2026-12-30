import { useEffect, useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { pick, shuffle } from "../types";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { CAR_COLORS, CarSide, Cone, Cop, Guide, StartCard, todayOf, useFrame } from "./Parts";

const W = 400;
const H = 190;
const ROAD_Y = 150;
const STOP_X = 284;
const S = 1.4;
const BLOW = 2.6; // 꾹 누르는 시간
type Verdict = "pass" | "stop" | "cancel";
type Driver = { bac: number; line: string; refuse: boolean; verdict: Verdict };

const verdictOf = (bac: number): Verdict => (bac >= 0.08 ? "cancel" : bac >= 0.03 ? "stop" : "pass");
const LINES = {
  sober: ["오늘 하루 종일 일만 했어요", "저는 운전해야 해서 콜라만 마셨어요", "안 마셨어요, 바빠요"],
  low: ["맥주 한 잔밖에 안 했는데요", "아까 마셨는데 다 깼어요", "안 마셨어요"],
  high: ["조금... 조금만요", "괜찮아요 괜찮아, 집이 바로 앞이에요", "저 안 취했어요"],
};
const fmt = (b: number) => `${b.toFixed(3)}%`;
const V_NAME: Record<Verdict, string> = { pass: "통과", stop: "면허정지", cancel: "면허취소" };

function makeDrivers(drunk: number): Driver[] {
  const r = (a: number, b: number) => Math.round((a + Math.random() * (b - a)) * 1000) / 1000;
  const mk = (bac: number, pool: string[], refuse = false): Driver => ({ bac, line: pick(pool), refuse, verdict: verdictOf(bac) });
  const list: Driver[] = [
    mk(r(0, 0.012), LINES.sober),
    mk(r(0.021, 0.029), LINES.low), // 말은 수상한데 숫자는 통과
    mk(r(0.03, 0.038), LINES.low), // 아슬아슬 정지
    mk(r(0.045, 0.072), LINES.low),
    mk(r(0.081, 0.14), LINES.high, Math.random() < 0.7),
  ];
  list.push(drunk >= 0.5 ? mk(r(0.08, 0.11), LINES.high) : mk(r(0, 0.015), LINES.sober));
  return shuffle(list);
}

/** 밤 음주 단속. 측정기 버튼을 꾹 눌러 불게 하고, 숫자대로 처분을 고른다. */
export default function Breath({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const drivers = useMemo(() => makeDrivers(day.drunk), [day.drunk]);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    i: 0,
    t: 0,
    carX: W + 60,
    step: "arrive" as "arrive" | "blow" | "refuse" | "roll" | "judge" | "leave",
    hold: false,
    prog: 0,
    retry: 0,
    refuseT: 0,
    rollT: 0,
    rollShow: 0,
    correct: 0,
    wrong: 0,
    okList: [] as boolean[],
    msg: "",
    msgOk: true,
    msgT: 0,
    color: pick(CAR_COLORS),
    hintBlow: true,
    hintJudge: true,
  }).current;
  const d = drivers[Math.min(g.i, drivers.length - 1)];

  const finish = () => {
    setPhase("end");
    const c = g.correct;
    change({ perf: c === 6 ? 15 : c === 5 ? 11 : c === 4 ? 6 : c === 3 ? 0 : -5, hp: -5 - day.hp, stress: g.wrong >= 2 ? 6 : 2 });
    if (c === 6) note("good", "여섯 대 모두 숫자대로 처분했어요.");
    if (drivers.some((x, k) => x.verdict !== "pass" && !g.okList[k])) note("bad", "술 마신 운전자를 보냈어요.");
    note("hard", "찬바람 속에 밤새 차를 세웠어요.");
  };

  const next = () => {
    g.i++;
    if (g.i >= drivers.length) return finish();
    g.step = "arrive";
    g.carX = W + 60;
    g.prog = 0;
    g.refuseT = 0;
    g.color = pick(CAR_COLORS);
  };

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    g.msgT = Math.max(0, g.msgT - dt);
    if (g.step === "arrive") {
      g.carX = Math.max(STOP_X, g.carX - 260 * dt);
      if (g.carX <= STOP_X) g.step = "blow";
    } else if (g.step === "blow") {
      if (g.hold) {
        if (d.refuse && g.refuseT < 1) {
          g.prog = Math.min(0.18, g.prog + dt / BLOW);
          g.refuseT += dt;
          if (g.refuseT >= 1) {
            g.step = "refuse";
            g.hold = false;
          }
        } else {
          g.prog += dt / BLOW;
          if (g.prog >= 1) {
            g.prog = 1;
            g.hold = false;
            g.step = "roll";
            g.rollT = 0;
          }
        }
      } else if (g.prog > 0 && g.prog < 1) {
        g.prog = 0;
        g.retry++;
        g.msg = "다시 불어 주세요";
        g.msgOk = false;
        g.msgT = 1.2;
      }
    } else if (g.step === "roll") {
      g.rollT += dt;
      g.rollShow = Math.random() * 0.15;
      if (g.rollT >= 0.9) g.step = "judge";
    } else if (g.step === "leave") {
      g.carX -= 300 * dt;
      if (g.carX < -60) next();
    }
    draw((n) => n + 1);
  });

  const judge = (v: Verdict) => {
    if (g.step !== "judge") return;
    const ok = v === d.verdict;
    g.okList[g.i] = ok;
    if (ok) g.correct++;
    else g.wrong++;
    g.msg = ok ? "맞아요" : `${fmt(d.bac)}는 ${V_NAME[d.verdict]}`;
    g.msgOk = ok;
    g.msgT = 1.5;
    g.hintJudge = false;
    change(ok ? {} : { stress: 3 });
    g.step = "leave";
    draw((n) => n + 1);
  };
  const insist = (again: boolean) => {
    g.hold = false;
    if (again) {
      d.refuse = false;
      g.refuseT = 1;
      g.prog = 0;
      g.step = "blow";
      g.msg = "불겠대요";
      g.msgOk = true;
      g.msgT = 1.2;
    } else {
      g.okList[g.i] = false;
      g.wrong++;
      g.msg = "거부도 처벌 대상이에요";
      g.msgOk = false;
      g.msgT = 1.6;
      g.step = "leave";
    }
    draw((n) => n + 1);
  };

  const down = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    if (g.step === "blow") {
      g.hold = true;
      g.hintBlow = false;
    }
  };
  const up = () => {
    g.hold = false;
  };
  useEffect(() => {
    if (phase !== "run") return;
    const dn = (e: KeyboardEvent) => {
      if (e.code === "Space" && g.step === "blow") {
        e.preventDefault();
        g.hold = true;
        g.hintBlow = false;
      }
    };
    const upk = (e: KeyboardEvent) => {
      if (e.code === "Space") g.hold = false;
    };
    window.addEventListener("keydown", dn);
    window.addEventListener("keyup", upk);
    return () => {
      window.removeEventListener("keydown", dn);
      window.removeEventListener("keyup", upk);
    };
  }, [phase, g]);

  const shownBac = g.step === "roll" ? g.rollShow : g.step === "judge" || g.step === "leave" ? d.bac : null;

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.correct >= 5 ? "good" : g.correct >= 3 ? "info" : "bad"} title={`맞게 처분 ${g.correct}/6`} emoji="🌬️">
          {g.retry ? `다시 분 사람 ${g.retry}명` : "모두 한 번에 불었어요"}
        </Result>
        <Callout title="실제로는">말이 아니라 숫자로 정해요, 0.03%부터 처벌이에요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          퇴근하기
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={phase === "ready" ? "여섯 대 모두 숫자대로 처분하기" : `${Math.min(g.i + 1, 6)}번째 차 · 맞음 ${g.correct}`} />

      <div className="relative mx-auto w-full max-w-[600px] overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#141A3A] shadow-[4px_4px_0_#1B2559]">
        <svg viewBox={`0 0 ${W} ${H}`} className="block w-full select-none" role="img" aria-label="밤 단속 현장" data-state={JSON.stringify({ i: g.i, step: g.step, prog: Math.round(g.prog * 100), bac: d.bac, verdict: d.verdict, refuse: d.refuse, correct: g.correct, wrong: g.wrong })}>
          <rect x={0} y={0} width={W} height={H} fill="#141A3A" />
          {[30, 80, 140, 210, 290, 350].map((x, i) => (
            <circle key={x} cx={x} cy={14 + (i % 3) * 9} r={1.2} fill="#fff" opacity={0.7} />
          ))}
          <circle cx={340} cy={30} r={12} fill="#FFF3B0" />
          {[0, 110, 230, 320].map((x, i) => (
            <rect key={x} x={x} y={50 + (i % 2) * 14} width={70} height={56} fill="#1F2750" />
          ))}
          {[20, 40, 130, 150, 250, 340].map((x, i) => (
            <rect key={x} x={x} y={62 + (i % 3) * 12} width={8} height={7} fill="#FFD84D" opacity={0.6} />
          ))}
          <rect x={0} y={106} width={W} height={16} fill="#2B335C" />
          <rect x={0} y={122} width={W} height={50} fill="#3A4160" />
          <rect x={0} y={172} width={W} height={H - 172} fill="#2B335C" />
          <line x1={0} y1={147} x2={W} y2={147} stroke="#FFD84D" strokeWidth={1.5} strokeDasharray="10 10" opacity={0.6} />
          {/* 가로등 */}
          <rect x={196} y={70} width={3} height={52} fill="#1B2559" />
          <path d="M160 122 L238 122 L212 76 L186 76 Z" fill="#FFF3B0" opacity={0.18} />
          <circle cx={198} cy={72} r={5} fill="#FFF3B0" />
          {/* 경찰차 */}
          <CarSide x={70} y={ROAD_Y} color="#F4F6FB" s={S} />
          <rect x={58} y={ROAD_Y - 20} width={24} height={6} rx={1.5} fill={Math.floor(g.t * 4) % 2 ? "#E0412E" : "#3A7BFF"} />
          <circle cx={70} cy={ROAD_Y - 16} r={46} fill={Math.floor(g.t * 4) % 2 ? "#E0412E" : "#3A7BFF"} opacity={0.12} />
          <rect x={50} y={ROAD_Y - 7} width={40} height={8} fill="#3A7BFF" />
          <text x={70} y={ROAD_Y - 0.5} fontSize={6} fontWeight="bold" fill="#fff" textAnchor="middle">
            POLICE
          </text>
          {[126, 150, 174].map((x) => (
            <Cone key={x} x={x} y={172} />
          ))}
          <rect x={300} y={118} width={60} height={14} rx={3} fill="#FFD84D" stroke="#1B2559" strokeWidth={1} />
          <text x={330} y={128.5} fontSize={9} fontWeight="bold" fill="#1B2559" textAnchor="middle">
            음주단속
          </text>
          {/* 들어오는 차 */}
          {g.step !== "arrive" || g.carX < W + 30 ? <CarSide x={g.carX} y={ROAD_Y} color={g.color} flip lights s={S} /> : null}
          {(g.step === "blow" || g.step === "refuse" || g.step === "roll" || g.step === "judge") && (
            <g>
              <rect x={STOP_X - 14} y={ROAD_Y - 12} width={12} height={9} fill="#1B2559" opacity={0.6} />
              <circle cx={STOP_X - 8} cy={ROAD_Y - 13} r={5} fill="#F1C9A5" stroke="#1B2559" strokeWidth={1} />
            </g>
          )}
          <Cop x={STOP_X - 48} y={ROAD_Y + 26} baton arm={g.hold} />
          {/* 운전자 말 */}
          {(g.step === "blow" || g.step === "refuse") && (
            <g>
              <rect x={W - 206} y={66} width={200} height={24} rx={8} fill="#fff" stroke="#1B2559" strokeWidth={1.2} />
              <path d={`M${STOP_X - 6} 100 L${STOP_X - 12} 90 L${STOP_X + 4} 90 Z`} fill="#fff" stroke="#1B2559" strokeWidth={1.2} />
              <rect x={STOP_X - 11} y={88} width={14} height={3} fill="#fff" />
              <text x={W - 106} y={82} fontSize={10} fontWeight="bold" fill="#1B2559" textAnchor="middle">
                {g.step === "refuse" ? "안 불래요, 왜 저만 잡아요" : d.line}
              </text>
            </g>
          )}
          {g.msgT > 0 && (
            <g>
              <rect x={110} y={40} width={180} height={30} rx={8} fill={g.msgOk ? "#1E8E55" : "#E0412E"} />
              <text x={200} y={60} fontSize={13} fontWeight="bold" fill="#fff" textAnchor="middle">
                {g.msg}
              </text>
            </g>
          )}
        </svg>
      </div>

      {phase === "ready" && (
        <StartCard day={day} label="단속 시작" onStart={() => setPhase("run")}>
          차를 세워 불게 하고, 나온 숫자대로 처분해요
        </StartCard>
      )}

      {phase === "run" && (
        <div className="flex flex-col items-center gap-2">
          {/* 측정기 */}
          <div className="flex w-full max-w-xs items-center gap-3 rounded-2xl border-2 border-[#1B2559] bg-[#2B2F3A] p-2.5 shadow-[3px_3px_0_#1B2559]">
            <div className="flex-1">
              <div className="rounded-lg border border-[#1B2559] bg-[#9ED1F0] px-3 py-1.5 text-right font-mono text-2xl font-bold tabular-nums text-[#1B2559]">
                {shownBac === null ? (g.prog > 0 ? "불어요…" : "---") : fmt(shownBac)}
              </div>
              <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-[#1B2559]">
                <div className="h-full bg-[#A5E37A]" style={{ width: `${Math.round(g.prog * 100)}%` }} />
              </div>
            </div>
            <span className="text-2xl" aria-hidden>
              🌬️
            </span>
          </div>

          {g.step === "refuse" ? (
            <div className="grid w-full max-w-xs gap-2">
              <p className="text-center text-sm font-semibold">측정을 거부해요</p>
              <Btn onClick={() => insist(true)}>거부해도 처벌된다고 알리고 다시 요구</Btn>
              <Btn onClick={() => insist(false)}>뒤차가 밀리니 그냥 보내기</Btn>
            </div>
          ) : g.step === "judge" ? (
            <div className="flex w-full max-w-xs flex-col gap-2">
              <div className="grid grid-cols-3 gap-2">
                {(["pass", "stop", "cancel"] as Verdict[]).map((v) => (
                  <button key={v} type="button" onClick={() => judge(v)} className={`rounded-xl border-2 border-[#1B2559] py-2 text-sm font-bold shadow-[3px_3px_0_#1B2559] active:translate-y-0.5 active:shadow-[1px_1px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#FFD84D] ${v === "pass" ? "bg-[#A5E37A]" : v === "stop" ? "bg-[#FFD84D]" : "bg-[#FF6B5B] text-white"}`}>
                    {V_NAME[v]}
                    <span className="block text-[11px] font-semibold opacity-80">{v === "pass" ? "0.03 미만" : v === "stop" ? "0.03 ~ 0.08" : "0.08 이상"}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <button
                type="button"
                onPointerDown={down}
                onPointerUp={up}
                onPointerCancel={up}
                onContextMenu={(e) => e.preventDefault()}
                disabled={g.step !== "blow"}
                aria-pressed={g.hold}
                className={`h-16 w-full max-w-xs touch-none select-none rounded-2xl border-2 border-[#1B2559] text-xl font-bold shadow-[4px_4px_0_#1B2559] transition-colors focus-visible:outline-3 focus-visible:outline-[#3A7BFF] disabled:opacity-40 ${g.hold ? "translate-y-0.5 bg-[#3A7BFF] text-white shadow-[1px_1px_0_#1B2559]" : "bg-white"}`}
              >
                {g.hold ? "부는 중…" : g.step === "blow" ? "측정기 대기" : g.step === "roll" ? "측정 중" : "…"}
              </button>
              <p className={`text-sm font-semibold ${g.hintBlow && g.step === "blow" ? "" : "invisible"}`}>초록 막대가 찰 때까지 꾹 눌러요</p>
            </>
          )}
        </div>
      )}
    </div>
  );
}
