import { useEffect, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const LIMIT = 45;
const MAX = 8;
type Dir = 0 | 1 | 2 | 3; // 북 동 남 서
const NAMES = ["북쪽", "동쪽", "남쪽", "서쪽"];

/** 신호등이 꺼진 사거리. 한 방향씩 열어 차를 흘려보내고, 보행자가 기다리면 멈춰 세운다. */
export default function Traffic({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    q: [3, 2, 3, 2],
    open: -1 as number,
    wait: 0, // 방향을 바꾼 뒤 모두 멈추는 시간
    ped: 0, // 보행자가 기다린 시간(0이면 없음)
    pedOpen: 0,
    nextPed: 6,
    t: 0,
    horn: 0,
    jay: 0,
    pedOk: 0,
    passed: 0,
    hint: true,
  }).current;

  const finish = () => {
    setPhase("end");
    const bad = g.horn + g.jay;
    change({ perf: bad === 0 ? 14 : bad <= 2 ? 6 : -6, hp: -8 - day.hp, stress: bad <= 1 ? 3 : 8 });
    if (g.horn === 0) note("good", "네 방향 모두 막히지 않게 흘려보냈어요.");
    else note("bad", `차가 밀려 경적이 ${g.horn}번 울렸어요.`);
    if (g.jay > 0) note("bad", `기다리다 지친 보행자 ${g.jay}명이 그냥 건넜어요.`);
    note("hard", "차들 사이에 서서 팔을 계속 흔들었어요.");
  };

  useTick(phase === "run", 200, () => {
    g.t += 0.2;
    for (let d = 0; d < 4; d++) {
      const rate = (d % 2 === 0 ? 0.078 : 0.065) * day.cars;
      if (Math.random() < rate) {
        if (g.q[d] >= MAX) g.horn++;
        else g.q[d]++;
      }
    }
    if (g.wait > 0) g.wait -= 0.2;
    else if (g.pedOpen > 0) g.pedOpen -= 0.2;
    else if (g.open >= 0 && g.q[g.open] > 0 && Math.random() < 0.5) {
      g.q[g.open]--;
      g.passed++;
    }
    if (g.ped > 0) {
      g.ped += 0.2;
      if (g.ped > 7) {
        g.jay++;
        g.ped = 0;
        g.nextPed = g.t + 5 / day.walk;
      }
    } else if (g.t >= g.nextPed) g.ped = 0.2;
    if (g.t >= LIMIT) finish();
    draw((n) => n + 1);
  });

  const openDir = (d: Dir) => {
    if (phase !== "run" || g.open === d) return;
    g.hint = false;
    g.open = d;
    g.wait = 1;
    g.pedOpen = 0;
    draw((n) => n + 1);
  };
  const letPed = () => {
    if (phase !== "run" || g.ped <= 0) return;
    g.pedOk++;
    g.ped = 0;
    g.pedOpen = 2.4;
    g.nextPed = g.t + (6 + Math.random() * 6) / day.walk;
    draw((n) => n + 1);
  };

  useEffect(() => {
    if (phase !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      const m: Record<string, Dir> = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 };
      if (e.key in m) {
        e.preventDefault();
        openDir(m[e.key]);
      }
      if (e.key === " ") {
        e.preventDefault();
        letPed();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  if (phase === "ready")
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal="어느 쪽도 8대 넘게 밀리지 않게" />
        <Callout title={`${day.emoji} ${day.name}`}>{day.line}.</Callout>
        <Btn tone="primary" onClick={() => setPhase("run")} className="self-end">
          사거리로 나가기
        </Btn>
      </div>
    );

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.horn + g.jay === 0 ? "good" : g.horn + g.jay <= 2 ? "info" : "bad"} title={`보낸 차 ${g.passed}대 · 경적 ${g.horn} · 무단횡단 ${g.jay}`} emoji="🚦" />
        <Callout title="실제로는">수신호는 한 방향씩, 보행자가 먼저예요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  const moving = g.wait <= 0 && g.pedOpen <= 0 ? g.open : -1;
  const cell = (d: Dir, cls: string) => (
    <button
      type="button"
      onClick={() => openDir(d)}
      aria-label={`${NAMES[d]} 보내기, 대기 ${g.q[d]}대`}
      className={`flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-[#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${moving === d ? "bg-[#1E8E55] text-white" : g.q[d] >= MAX - 1 ? "bg-[#FFD9D3]" : "bg-white"} ${cls}`}
    >
      <span className="text-xs font-semibold">{NAMES[d]}</span>
      <span className="flex max-w-[72px] flex-wrap justify-center gap-0.5">
        {Array.from({ length: g.q[d] }, (_, i) => (
          <span key={i} className={`h-2 w-3 rounded-sm ${moving === d ? "bg-white" : "bg-[#1B2559]"}`} />
        ))}
      </span>
      <span className="font-display text-xl">{g.q[d]}</span>
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`경적 ${g.horn} · 무단횡단 ${g.jay}`} />
      <TimeBar left={LIMIT - g.t} total={LIMIT} />
      {g.hint && <p className="text-sm text-[#1B2559]/70">보낼 방향을 누르면 그쪽 차가 빠져요. 한 번에 한 방향.</p>}
      <div className="mx-auto grid w-full max-w-[420px] grid-cols-3 grid-rows-3 gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#C9CED8] p-3 shadow-[4px_4px_0_#1B2559]" style={{ aspectRatio: "1 / 1" }}>
        <div />
        {cell(0, "")}
        <div />
        {cell(3, "")}
        <button
          type="button"
          onClick={letPed}
          aria-label="보행자 건너게 하기"
          className={`flex flex-col items-center justify-center rounded-xl border-2 border-[#1B2559] text-center focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${g.pedOpen > 0 ? "bg-[#3A7BFF] text-white" : g.ped > 0 ? "bg-[#FFF3B0] animate-pulse" : "bg-[#8E97A8] text-white"}`}
        >
          <span className="text-2xl">{g.pedOpen > 0 ? "🚶" : g.ped > 0 ? "🙋" : "👮"}</span>
          <span className="text-xs font-semibold">{g.pedOpen > 0 ? "건너는 중" : g.ped > 0 ? `보행자 ${Math.max(0, Math.ceil(7 - g.ped))}초` : "나"}</span>
        </button>
        {cell(1, "")}
        <div />
        {cell(2, "")}
        <div />
      </div>
    </div>
  );
}
