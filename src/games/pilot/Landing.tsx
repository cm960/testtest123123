import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, cockpit, Guide, How, land, paint, poly, Screen, todayOf, useArrows, useFrame, type Input } from "./Parts";

const W = 400;
const H = 250;
const HOR = 88;
const LONG = 27;
const SHORT = 20;
/** 남은 시간 1초를 높이로 바꾸는 값(m) */
const HIGH = 5;
/** 바퀴가 닿기 전 살짝 드는 높이(m) */
const SOFT = [2, 12];
const whites = (h: number) => (h > 0.62 ? 4 : h > 0.27 ? 3 : h > -0.27 ? 2 : h > -0.62 ? 1 : 0);
type Touch = "soft" | "hard" | "long" | "side";

export default function Landing({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const busy = useMemo(() => Math.random() < 0.65, []);
  const seed = useMemo(() => Math.random() * 9, []);
  const [phase, setPhase] = useState<"ready" | "run" | "around" | "end">("ready");
  const [msg, setMsg] = useState({ text: "", bad: false });
  const [low, setLow] = useState(false);
  const [why, setWhy] = useState({ ok: true, title: "", text: "" });
  const [touch, setTouch] = useState<Touch>("soft");
  const cv = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const pad = useRef<HTMLSpanElement>(null);
  const input = useRef<Input>({ x: 0, y: 0 }).current;
  const g = useRef({ t: 0, left: LONG, h: 0.5, vh: 0, o: -0.4, vo: 0, turn: 0, block: busy, mode: "in" as "in" | "up" | "roll", up: 0, good: 0, all: 0, pts: 13, touch: "" as Touch | "", roll: 0, told: "", fair: true }).current;
  useArrows(phase === "run", input);

  const say = (text: string, bad = false) => {
    if (g.told === text) return;
    g.told = text;
    setMsg({ text, bad });
  };
  const start = () => {
    const first = g.turn === 0;
    Object.assign(g, { left: first ? LONG : SHORT, h: first ? 0.55 : -0.4, vh: 0, o: first ? -0.45 : 0.4, vo: 0, mode: "in", up: 0, touch: "", roll: 0, told: "", block: first && busy });
    input.x = input.y = 0;
    setLow(false);
    setPhase("run");
    say("조종간을 끌어 안내등을 흰 2·빨강 2로 맞춰요");
  };
  const shaky = () => Math.abs(g.h) > 0.62 || Math.abs(g.o) > 0.7;
  const around = (late = false) => {
    if (g.mode !== "in") return;
    g.mode = "up";
    g.fair = g.block || shaky();
    if (late) {
      g.pts -= 7;
      note("bad", "활주로에 비행기가 있는데 내려가려 했어요.");
      setWhy({ ok: false, title: "관제탑이 급히 막았어요", text: "앞 비행기가 아직 활주로에 있었어요" });
    } else if (g.block) {
      note("good", "활주로가 막힌 걸 보고 다시 올라갔어요.");
      setWhy({ ok: true, title: "부딪히기 전에 올라갔어요", text: "앞 비행기가 비켜난 뒤 다시 내려가요" });
    } else if (g.fair) {
      note("good", "흔들리는 착륙을 멈추고 다시 올라갔어요.");
      setWhy({ ok: true, title: "무리하지 않고 올라갔어요", text: "길을 다시 맞춰 내려가요" });
    } else {
      g.pts -= 2;
      setWhy({ ok: false, title: "올라갈 까닭이 없었어요", text: "연료와 시간을 더 썼어요" });
    }
    say("힘을 올려 다시 올라가요");
  };
  const flare = () => {
    if (g.mode !== "in" || g.touch) return;
    const m = g.left * HIGH;
    g.touch = m > SOFT[1] ? "long" : m < SOFT[0] ? "hard" : "soft";
    say("비행기 앞을 살짝 들었어요");
  };

  const draw = () =>
    paint(cv.current, W, H, (c) => {
      const hor = HOR + g.up * 130 + (g.touch && g.mode === "in" ? 8 : 0);
      land(c, W, H, hor, day, g.t);
      // 바른 길로 내려가면 활주로 앞쪽은 늘 같은 높이에 보인다
      const z = 0.55 + g.left * 0.24;
      const far = z + 5.5;
      const eye = 58 * (1 + 0.5 * g.h) * (1 + g.up * 2);
      const yAt = (q: number) => hor + (eye * z) / q;
      const xAt = (side: number, q: number) => W / 2 - (g.o * 105 * z) / q + (side * 44) / q;
      const near = g.mode === "roll" ? z * 0.3 : z;
      const quad = (a: number, b: number, q0: number, q1: number, fill: string) => poly(c, [[xAt(a, q0), yAt(q0)], [xAt(b, q0), yAt(q0)], [xAt(b, q1), yAt(q1)], [xAt(a, q1), yAt(q1)]], fill);
      quad(-1.2, 1.2, near, far, "#8D97AA");
      quad(-1, 1, near, far, "#596379");
      for (let i = 0; i < 6; i++) quad(-0.8 + i * 0.28, -0.66 + i * 0.28, z + 0.05, z + 0.3, "#fff");
      for (let q = z + 0.6; q < far - 0.3; q += 0.65) quad(-0.05, 0.05, q, q + 0.32, "#fff");
      if (g.block && g.left < 13) {
        const q = z + 0.7;
        const s = 62 / q;
        c.save();
        c.translate(xAt(0, q), yAt(q));
        c.scale(s / 30, s / 30);
        poly(c, [[-26, -7], [26, -7], [26, -3], [4, 1], [-4, 1], [-26, -3]], "#C9D2E0");
        poly(c, [[-2, -26], [2, -26], [3, -8], [-3, -8]], "#E0412E");
        c.fillStyle = "#fff";
        c.beginPath();
        c.arc(0, -5, 7.5, 0, 7);
        c.fill();
        c.strokeStyle = "#1B2559";
        c.lineWidth = 1.3;
        c.stroke();
        c.restore();
      }
      const n = whites(g.h);
      const lamp = (x: number, y: number, r: number, i: number) => {
        c.fillStyle = i < n ? "#fff" : "#FF3B2B";
        c.strokeStyle = "#1B2559";
        c.lineWidth = r / 4;
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.fill();
        c.stroke();
      };
      if (g.mode === "in") for (let i = 0; i < 4; i++) lamp(xAt(-1.3, z + 0.25) - (3.4 - i) * Math.max(6, 11 / z), yAt(z + 0.25), Math.max(2.2, 4 / z), i);
      cockpit(c, W, H);
      c.fillStyle = "#1B2559";
      c.beginPath();
      c.roundRect(W / 2 - 74, 6, 148, 34, 12);
      c.fill();
      for (let i = 0; i < 4; i++) lamp(W / 2 - 45 + i * 30, 23, 10, i);
      c.fillStyle = "#1B2559";
      c.fillRect(W - 84, 6, 78, 34);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = "700 17px Pretendard, sans-serif";
      c.fillText(`${g.mode === "roll" ? 0 : Math.max(0, Math.round((g.left + g.up * 20) * HIGH))}m`, W - 45, 29);
    });

  const settle = () => {
    const t: Touch = Math.abs(g.o) > 0.7 ? "side" : g.touch === "soft" && Math.abs(g.h) > 0.75 ? "hard" : g.touch || "hard";
    g.touch = t;
    setTouch(t);
    const steady = g.good / Math.max(1, g.all);
    if (steady < 0.35) g.pts -= 5;
    else if (steady < 0.6) g.pts -= 2;
    g.pts -= { soft: 0, long: 3, hard: 5, side: 9 }[t];
    if (steady >= 0.6) note("good", "안내등을 보며 바른 길로 내려왔어요.");
    if (t === "soft") note("good", "바퀴를 부드럽게 내려놓았어요.");
    if (t === "hard") note("bad", "바퀴가 땅에 세게 부딪혔어요.");
    if (t === "long") note("bad", "너무 일찍 들어 멀리 가서 닿았어요.");
    if (t === "side") note("bad", "활주로 옆으로 치우쳐 내렸어요.");
    note("hard", "마지막 몇 분에 온 신경을 쏟았어요.");
    change({ perf: Math.max(-12, g.pts), hp: -7 - day.hp, stress: g.pts >= 9 ? 3 : 9 });
    setPhase("end");
  };
  useFrame(phase === "run", (dt) => {
    g.t += dt;
    if (pad.current) pad.current.style.transform = `translate(${input.x * 38}px, ${-input.y * 38}px)`;
    if (g.mode === "up") {
      g.up += dt * 0.55;
      if (g.up > 1) {
        g.turn++;
        return setPhase("around");
      }
    } else if (g.mode === "roll") {
      g.roll += dt;
      if (g.roll > 1.3) return settle();
    } else {
      g.left -= dt;
      const calm = Math.min(1, g.left / 4);
      const s = g.t + seed;
      g.vh += (day.gust * calm * (Math.sin(s * 0.9) + 0.8 * Math.sin(s * 2.1)) + input.y * 1.5 - g.vh * 1.6) * dt;
      g.vo += (day.wind * calm * (Math.sin(s * 0.6 + 2) + 0.7 * Math.sin(s * 1.7)) + input.x * 1.5 - g.vo * 1.6) * dt;
      g.h = Math.max(-1.1, Math.min(1.1, g.h + g.vh * dt));
      g.o = Math.max(-1.1, Math.min(1.1, g.o + g.vo * dt));
      g.all += dt;
      if (Math.abs(g.h) <= 0.3 && Math.abs(g.o) <= 0.4) g.good += dt;
      const m = g.left * HIGH;
      if (g.block && g.left < 5) {
        around(true);
      } else if (m <= 22) {
        setLow(true);
        if (!g.touch && !g.block) say(`부기장: ${Math.max(0, Math.ceil(m / 3) * 3)}미터`);
      } else if (g.block && g.left < 12) say("활주로를 잘 봐요");
      else if (g.left < 14 && shaky()) say("길에서 많이 벗어났어요", true);
      else if (g.left < LONG - 3 || g.turn) {
        const n = whites(g.h);
        say(n > 2 ? "너무 높아요" : n < 2 ? "너무 낮아요" : Math.abs(g.o) > 0.4 ? (g.o > 0 ? "오른쪽으로 치우쳤어요" : "왼쪽으로 치우쳤어요") : "바른 길이에요", n === 0 || n === 4);
      }
      if (g.mode === "in" && g.left <= 0) {
        g.left = 0;
        g.mode = "roll";
        say("바퀴가 닿았어요");
      }
    }
    draw();
    if (root.current) root.current.dataset.sim = JSON.stringify({ h: +g.h.toFixed(2), o: +g.o.toFixed(2), vh: +g.vh.toFixed(2), vo: +g.vo.toFixed(2), m: Math.round(g.left * HIGH), block: g.block, mode: g.mode });
  });
  useEffect(() => {
    if (phase === "run") draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const aim = (e: React.PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const f = (v: number) => (Math.abs(v) < 0.12 ? 0 : Math.max(-1, Math.min(1, v)));
    input.x = f((e.clientX - b.left - b.width / 2) / 48);
    input.y = f(-(e.clientY - b.top - b.height / 2) / 48);
  };
  const free = () => (input.x = input.y = 0);
  const end = {
    soft: ["good", "부드럽게 내려앉았어요", "승객들이 닿은 줄도 몰랐어요"],
    hard: ["bad", "쿵 하고 닿았어요", "정비사가 바퀴를 살펴봐야 해요"],
    long: ["info", "활주로를 길게 썼어요", "너무 높은 곳에서 앞을 들었어요"],
    side: ["bad", "활주로 가장자리에 닿았어요", "많이 치우쳤을 때는 다시 올라가야 해요"],
  }[touch] as ["good" | "bad" | "info", string, string];

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="안내등을 흰색 2개, 빨간색 2개로 맞춰 내려가요." />
      {phase === "ready" && (
        <>
          <How
            rows={[
              [<Lamps key="a" n={3} />, "흰 등이 많으면 너무 높아요", "조종간을 아래로 밀어요. 빨간 등이 많으면 위로 당겨요."],
              ["🛫", "활주로가 막혔으면 다시 올라가요", "길에서 많이 벗어났을 때도 다시 올라가는 게 안전해요."],
              ["12m", "12미터보다 낮아지면 살짝 들기", "부기장이 높이를 불러 줘요. 너무 일찍 누르면 멀리 가서 닿아요."],
            ]}
          />
          <Btn tone="primary" className="self-end" onClick={start}>제주 공항으로 내려가기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <div ref={root} className="flex flex-col gap-3" data-sim="">
            <p role="status" className={`flex min-h-12 items-center rounded-2xl border-2 border-[#1B2559] px-4 py-2 font-semibold leading-snug ${msg.bad ? "bg-[#E0412E] text-white" : "bg-white"}`}>{msg.text}</p>
            <Screen ref={cv} w={W} h={H} label="조종실에서 본 활주로와 높이 안내등" className="mx-auto max-w-2xl" />
            <div className="mx-auto flex w-full max-w-2xl items-center gap-4">
              <div
                aria-label="조종간. 끌거나 화살표 키로 움직여요"
                role="group"
                data-act="stick"
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId);
                  aim(e);
                }}
                onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && aim(e)}
                onPointerUp={free}
                onPointerCancel={free}
                onLostPointerCapture={free}
                className="relative grid size-36 shrink-0 cursor-grab touch-none select-none place-items-center rounded-full border-2 border-[#1B2559] bg-[#DDF3FC] active:cursor-grabbing"
              >
                <span className="absolute top-0.5 text-sm" aria-hidden>▲</span>
                <span className="absolute bottom-0.5 text-sm" aria-hidden>▼</span>
                <span className="absolute left-1.5 text-sm" aria-hidden>◀</span>
                <span className="absolute right-1.5 text-sm" aria-hidden>▶</span>
                <span ref={pad} className="size-16 rounded-full border-2 border-[#1B2559] bg-[#5CC8F2] shadow-[2px_2px_0_#1B2559]" />
              </div>
              <div className="grid flex-1 gap-3">
                <Btn data-act="around" className="!px-2" onClick={() => around()}>다시 올라가기</Btn>
                <Btn data-act="flare" tone="primary" className="!px-2 !py-4" disabled={!low} onClick={flare}>살짝 들기</Btn>
              </div>
            </div>
          </div>
        </Board>
      )}
      {phase === "around" && (
        <>
          <Result tone={why.ok ? "good" : "bad"} title={why.title}>{why.text}</Result>
          <Btn tone="primary" className="self-end" onClick={start}>다시 내려가기</Btn>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={end[0]} title={end[1]}>{end[2]}</Result>
          <Callout title="실제로는 이래요">착륙이 불안하면 다시 올라가는 것이 실수가 아니라 옳은 선택이에요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>승객 배웅하기</Btn>
        </>
      )}
    </div>
  );
}

function Lamps({ n }: { n: number }) {
  return (
    <span className="flex gap-0.5">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`size-2.5 rounded-full border border-[#1B2559] ${i < n ? "bg-white" : "bg-[#E0412E]"}`} />
      ))}
    </span>
  );
}
