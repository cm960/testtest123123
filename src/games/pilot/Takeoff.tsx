import { useEffect, useMemo, useRef, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, cockpit, Guide, How, land, paint, poly, Screen, Sides, todayOf, useArrows, useFrame, type Input } from "./Parts";

const W = 400;
const H = 250;
const HOR = 100;
/** 이 속도를 넘으면 멈출 수 없다 / 이 속도부터 뜰 수 있다 (km/h, 체험용) */
const DECIDE = 240;
const LIFT = 270;
const RATE = 18;
const FIRE = ["엔진 하나의 힘이 떨어져요", "엔진 불 경고등이 켜졌어요"];
const LATE = ["새 한 마리가 창문에 부딪혔어요", "문 경고등이 깜빡였어요"];

/** early: 결심 속도 전 엔진 고장, late: 결심 속도를 지난 뒤의 작은 이상, calm: 아무 일 없음 */
type Run = { kind: "early" | "late" | "calm"; at: number; text: string };
type Out = { ok: boolean; title: string; why: string; again: boolean };
const makeRun = (kind: Run["kind"]): Run => ({
  kind,
  at: kind === "early" ? 120 + Math.random() * 75 : DECIDE + 5,
  text: kind === "early" ? pick(FIRE) : kind === "late" ? pick(LATE) : "",
});

export default function Takeoff({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const first = useMemo(() => makeRun(Math.random() < 0.7 ? "early" : "late"), []);
  const [phase, setPhase] = useState<"ready" | "run" | "out" | "end">("ready");
  const [msg, setMsg] = useState("");
  const [warn, setWarn] = useState(false);
  const [out, setOut] = useState<Out | null>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const input = useRef<Input>({ x: 0, y: 0 }).current;
  const g = useRef({ run: first, t: 0, v: 0, o: 0, vo: 0, dist: 0, up: 0, mode: "roll" as "roll" | "stop" | "fly", rung: false, called: 0, liftT: 0, off: 0, pts: 13, wait: 0, stopped: 0, hint: "" }).current;
  useArrows(phase === "run", input);

  const go = (run: Run) => {
    Object.assign(g, { run, t: 0, v: 0, o: 0, vo: 0, dist: 0, up: 0, mode: "roll", rung: false, called: 0, liftT: 0, wait: 0, stopped: 0, hint: "" });
    input.x = 0;
    setMsg("관제탑: 이륙해도 좋습니다");
    setWarn(false);
    setOut(null);
    setPhase("run");
  };
  const end = (o: Out, lose: number) => {
    g.pts -= lose;
    setOut(o);
    setPhase("out");
  };
  const say = (text: string, bad = false) => {
    setMsg(text);
    setWarn(bad);
  };
  const stop = () => {
    if (g.mode !== "roll") return;
    g.mode = "stop";
    g.stopped = g.v;
    say("온 힘을 다해 멈추는 중이에요");
  };
  const lift = () => {
    if (g.mode !== "roll") return;
    if (g.v < LIFT - 4) {
      if (!g.hint) g.pts -= 3;
      g.hint = "early";
      return say("아직 느려요. 꼬리가 땅에 닿을 뻔했어요", true);
    }
    g.mode = "fly";
    say("바퀴가 땅에서 떨어졌어요");
  };

  const draw = () =>
    paint(cv.current, W, H, (c) => {
      const hor = HOR + g.up * 120;
      land(c, W, H, hor, day, g.t);
      const eye = 1 + g.up * 1.6;
      const yAt = (z: number) => hor + (150 * eye) / z;
      const xAt = (side: number, z: number) => W / 2 + ((side - g.o) * 170) / z;
      const quad = (a: number, b: number, z0: number, z1: number, fill: string) => poly(c, [[xAt(a, z0), yAt(z0)], [xAt(b, z0), yAt(z0)], [xAt(b, z1), yAt(z1)], [xAt(a, z1), yAt(z1)]], fill);
      quad(-1.15, 1.15, 0.7, 60, "#8D97AA");
      quad(-1, 1, 0.7, 60, "#596379");
      for (let k = 15; k >= 0; k--) {
        const z = k * 2.4 + 0.8 - (g.dist % 2.4);
        if (z < 0.7) continue;
        quad(-0.05, 0.05, z, z + 1.1, "#fff");
        for (const s of [-1.08, 1.08]) {
          c.fillStyle = "#FFE38A";
          c.beginPath();
          c.arc(xAt(s, z), yAt(z), Math.min(6, 7 / z + 0.8), 0, 7);
          c.fill();
        }
      }
      cockpit(c, W, H);
      const bx = 60;
      const bw = 330;
      const px = (v: number) => bx + (v / 300) * bw;
      c.fillStyle = "#1B2559";
      c.fillRect(0, 0, W, 40);
      c.fillStyle = "#46527D";
      c.fillRect(bx, 17, bw - 10, 9);
      c.fillStyle = g.v < DECIDE ? "#8ADBA9" : "#FFC93C";
      c.fillRect(bx, 17, (g.v / 300) * bw, 9);
      c.fillStyle = "#fff";
      c.textAlign = "center";
      c.font = "700 11px Pretendard, sans-serif";
      for (const [v, n] of [[DECIDE, "결심"], [LIFT, "뜨기"]] as const) {
        c.fillRect(px(v) - 1, 13, 2, 17);
        c.fillText(n, px(v), 10);
      }
      c.font = "700 21px Pretendard, sans-serif";
      c.fillText(String(Math.round(g.v)), 32, 27);
      c.font = "600 9px Pretendard, sans-serif";
      c.fillText("km/h", 32, 37);
    });

  useFrame(phase === "run", (dt) => {
    g.t += dt;
    g.dist += (g.v / 3.6) * dt * 0.13;
    const push = day.wind * (Math.sin(g.t * 0.7) + 0.7 * Math.sin(g.t * 1.9 + 1));
    if (g.mode !== "fly") {
      g.vo += (push * Math.min(1, g.v / 90) + input.x * 1.7 - g.vo * 1.4) * dt;
      g.o = Math.max(-1.05, Math.min(1.05, g.o + g.vo * dt * 0.8));
      if (Math.abs(g.o) > 0.6) g.off += dt;
    }
    if (g.mode === "roll") {
      g.v = Math.min(292, g.v + RATE * dt * Math.min(1, 0.5 + g.t / 3));
      if (g.run.kind !== "calm" && !g.rung && g.v >= g.run.at) {
        g.rung = true;
        say(g.run.text, true);
      }
      if (g.called === 0 && g.v >= DECIDE) {
        g.called = 1;
        if (!g.rung) say("부기장: 결심 속도입니다");
      }
      if (g.called === 1 && g.v >= LIFT) {
        g.called = 2;
        say("부기장: 당기세요");
      }
      if (g.called === 2) {
        g.liftT += dt;
        if (g.liftT > 3.5) {
          g.mode = "fly";
          g.pts -= 5;
          note("bad", "조종간을 늦게 당겼어요.");
          say("부기장이 함께 당겨 겨우 떠올랐어요", true);
        }
      }
    } else if (g.mode === "stop") {
      g.v = Math.max(0, g.v - 62 * dt);
      if (g.v === 0) {
        g.wait += dt;
        if (g.wait > 0.5) {
          if (g.stopped >= DECIDE) {
            note("bad", "멈출 수 없는 속도에서 멈췄어요.");
            end({ ok: false, title: "활주로 끝을 지나쳤어요", why: "결심 속도가 넘으면 뜨는 쪽이 안전해요", again: true }, 10);
          } else if (g.rung) {
            note("good", "엔진 고장에 바로 이륙을 멈췄어요.");
            end({ ok: true, title: "활주로 안에서 멈췄어요", why: "엔진을 고친 비행기로 다시 출발해요", again: true }, 0);
          } else end({ ok: false, title: "멈출 까닭이 없었어요", why: "뒤 비행기들이 기다렸어요", again: true }, 4);
        }
      }
    } else {
      g.v = Math.min(300, g.v + 6 * dt);
      g.up += dt * 0.42;
      if (g.up > 1.25) {
        if (g.run.kind === "early") {
          note("bad", "엔진이 고장 났는데 이륙했어요.");
          end({ ok: false, title: "엔진 하나로 겨우 되돌아왔어요", why: "결심 속도 전에 엔진이 고장 나면 멈춰야 해요", again: true }, 10);
        } else end({ ok: true, title: "제주로 떠올랐어요", why: g.run.kind === "late" ? "살펴보니 비행에는 이상이 없어요" : "바퀴를 접고 구름 위로 올라가요", again: false }, 0);
      }
    }
    draw();
    if (root.current) root.current.dataset.sim = JSON.stringify({ v: Math.round(g.v), o: +g.o.toFixed(2), kind: g.run.kind, rung: g.rung, mode: g.mode });
  });
  useEffect(() => {
    if (phase === "run") draw();
    // 처음 한 장만 그린다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const finish = () => {
    if (g.off > 1.5) {
      g.pts -= 3;
      note("bad", "활주로 가운데를 자주 벗어났어요.");
    }
    if (g.pts >= 11) note("good", "흔들림 없이 떠올랐어요.");
    note("hard", "멈출지 뜰지 몇 초 안에 정해야 했어요.");
    change({ perf: Math.max(-12, g.pts), hp: -5 - Math.round(day.hp / 2), stress: g.pts >= 10 ? 5 : 10 });
    setPhase("end");
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="활주로 가운데로 달려 비행기를 띄워요." />
      {phase === "ready" && (
        <>
          <How
            rows={[
              ["◀▶", "바람에 밀리면 반대로 밀어요", "흰 점선이 화면 가운데에 오게 해요."],
              ["✋", "결심 속도 전에 엔진이 고장 나면 멈춰요", `${DECIDE}이 넘으면 멈출 곳이 모자라 그대로 떠야 해요.`],
              ["⬆", `${LIFT}이 되면 조종간을 당겨요`, "부기장이 \"당기세요\"라고 말해 줘요."],
            ]}
          />
          <Btn tone="primary" className="self-end" onClick={() => go(first)}>활주로로 나가기</Btn>
        </>
      )}
      {phase === "run" && (
        <Board>
          <div ref={root} className="flex flex-col gap-3" data-sim="">
            <p role="status" className={`flex min-h-14 items-center rounded-2xl border-2 border-[#1B2559] px-4 py-2 font-semibold leading-snug ${warn ? "bg-[#E0412E] text-white" : "bg-white"}`}>{msg}</p>
            <Screen ref={cv} w={W} h={H} label="조종실에서 본 활주로" className="mx-auto max-w-2xl" />
            <Sides input={input}>
              <div className="grid grid-cols-2 gap-2">
                <Btn data-act="stop" className="!bg-[#E0412E] !px-1 !text-white" onClick={stop}>멈추기</Btn>
                <Btn data-act="lift" tone="primary" className="!px-1" onClick={lift}>당기기</Btn>
              </div>
            </Sides>
          </div>
        </Board>
      )}
      {(phase === "out" || phase === "end") && out && (
        <>
          <Result tone={out.ok ? "good" : "bad"} title={out.title}>{out.why}</Result>
          {phase === "out" ? (
            <Btn tone="primary" className="self-end" onClick={() => (out.again ? go(makeRun(g.run.kind === "early" && Math.random() < 0.6 ? "late" : "calm")) : finish())}>{out.again ? "다시 활주로로 가기" : "고도 올리기"}</Btn>
          ) : (
            <>
              <Callout title="실제로는 이래요">이륙하기 전에 날씨와 무게에 맞춰 결심 속도를 미리 계산해요.</Callout>
              <Btn tone="primary" className="self-end" onClick={done}>구름 위로 가기</Btn>
            </>
          )}
        </>
      )}
    </div>
  );
}
