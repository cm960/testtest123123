import { useMemo, useRef, useState, type ReactNode } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import Demo from "./Demo";
import { Board, Guide, TimeBar, todayOf, useFrame } from "./Parts";
import { HIGH, LOW, Scene, STEP, type Painter } from "./Scene";

const LIMIT = 48;
const MONTH = LIMIT / 6;
type Shock = { at: number; by: number; text: string };
const ups = ["가수가 우리 컵을 써서 주문이 늘어요", "학교 단체 주문이 몰려요"];
const downs = ["경쟁 회사가 값을 내려 주문이 줄어요", "비가 이어져 가게 손님이 줄어요"];

/** 앞날의 주문(예상)은 보이지만 뜻밖의 일은 일어난 뒤에야 보인다 */
export default function Factory({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const plan = useMemo(() => {
    const a = Math.random() * 6;
    const b = Math.random() * 6;
    const first = Math.random() < 0.5;
    const shock = (at: number, up: boolean): Shock => ({ at, by: up ? 19 : -19, text: pick(up ? ups : downs) });
    return { a, b, shocks: [shock(12 + Math.random() * 4, first), shock(29 + Math.random() * 4, !first)] };
  }, []);
  const want = (t: number, now: number) => {
    const v = 50 + day.wave * Math.sin(t * 0.26 + plan.a) + 5 * Math.sin(t * 0.7 + plan.b);
    return Math.max(8, Math.min(94, plan.shocks.reduce((s, k) => (k.at <= now ? s + k.by * Math.max(0, Math.min(1, (t - k.at) / 2.5)) * (t > k.at + 12 ? Math.max(0, 1 - (t - k.at - 12) / 4) : 1) : s), v)));
  };
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [lever, setLever] = useState(50);
  const [demo, setDemo] = useState(false);
  const view = useRef<Painter>(null);
  const [, draw] = useState(0);
  const g = useRef({ t: 0, make: 50, stock: 50, empty: 0, full: 0, hist: [50], known: 0, drawn: 0, msg: "", help: Math.min(2, Number(mem.saved ?? 0)) }).current;

  const finish = () => {
    setPhase("end");
    const out = (g.empty + g.full) / LIMIT;
    change({ perf: out <= 0.06 ? 15 : out <= 0.2 ? 7 : out <= 0.4 ? -3 : -10, hp: -6 - day.hp, stress: out <= 0.2 ? 4 : 9 });
    if (out <= 0.2) note("good", "주문에 맞춰 공장을 잘 움직였어요.");
    if (g.empty > LIMIT * 0.12) note("bad", "컵이 없어 손님을 돌려보냈어요.");
    if (g.full > LIMIT * 0.12) note("bad", "안 팔린 컵이 창고에 넘쳤어요.");
    note("hard", "앞날을 다 모른 채 결정해야 했어요.");
  };
  useFrame(phase === "run", (dt) => {
    const was = g.t;
    g.t += dt;
    // 사람과 재료를 바꾸는 데 시간이 걸려 공장 속도는 늦게 따라온다
    g.make += (lever - g.make) * Math.min(1, dt / 1.5);
    g.stock = Math.max(0, Math.min(100, g.stock + (g.make - want(g.t, g.t)) * dt * 0.62));
    if (g.stock < LOW) g.empty += dt;
    if (g.stock > HIGH) g.full += dt;
    while (g.hist.length <= g.t / STEP) g.hist.push(g.make);
    for (const k of plan.shocks) {
      if (was >= k.at || g.t < k.at) continue;
      g.msg = k.text;
      g.known++;
      g.drawn = 0;
    }
    if (g.t >= LIMIT) return finish();
    view.current?.paint(g, g.hist);
    // 글자와 남은 시간은 1초에 네 번만 다시 그린다
    if (g.t - g.drawn < 0.25) return;
    g.drawn = g.t;
    draw((n) => n + 1);
  });

  const out = (g.empty + g.full) / LIMIT;
  const shock = plan.shocks[g.known - 1];
  const okPct = Math.round((1 - out) * 100);
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="창고가 비거나 넘치지 않게 공장 속도를 맞춰요." />
      {phase === "ready" && (
        <>
          <Panel className="grid gap-4 leading-relaxed">
            <Row color="#3A7BFF" name="파란 선은 들어오는 주문이에요">회색 칸에서 앞으로 들어올 주문을 미리 볼 수 있어요.</Row>
            <Row color="#F08A24" name="주황 선은 공장이 만드는 컵이에요">속도를 바꾸면 1~2초 뒤에 따라와서, 주문이 변하기 전에 미리 움직여야 해요.</Row>
            <Row color="#8ADBA9" name="창고 막대를 초록 칸에 지켜요">주문보다 적게 만들면 창고가 비고, 많이 만들면 넘쳐요.</Row>
            <Row color="#FFC93C" name={g.help ? `비상금은 ${g.help}번 쓸 수 있어요` : "아침에 남긴 비상금이 없어요"}>{g.help ? "누르면 창고가 바로 알맞게 맞춰져요." : "창고가 비거나 넘치면 속도로만 되돌려야 해요."}</Row>
          </Panel>
          <div className="grid gap-3 sm:grid-cols-2">
            <Btn onClick={() => setDemo(true)}>영상으로 방법 보기</Btn>
            <Btn tone="primary" onClick={() => setPhase("run")}>공장 돌리기</Btn>
          </div>
        </>
      )}
      {demo && (
        <Demo
          onClose={() => setDemo(false)}
          onStart={() => {
            setDemo(false);
            setPhase("run");
          }}
        />
      )}
      {phase === "run" && (
        <>
          <Board><TimeBar left={LIMIT - g.t} total={LIMIT} /></Board>
          <Scene ref={view} want={(t) => want(t, plan.shocks[g.known - 1]?.at ?? 0)} version={g.known} limit={LIMIT} news={shock && { text: shock.text, up: shock.by > 0 }} />
          <div className="flex min-h-12 items-center justify-between gap-3">
            <p role="status" className="font-semibold">{g.msg || (g.t < MONTH ? "주황 선이 파란 선을 따라가게 속도를 맞춰요" : `${Math.min(6, Math.floor(g.t / MONTH) + 1)}번째 달이에요`)}</p>
            {g.help > 0 && (
              <Btn
                data-act="help"
                className="shrink-0 !px-3 !py-2 text-sm"
                onClick={() => {
                  g.help--;
                  g.stock = 50;
                  g.msg = "비상금으로 창고를 알맞게 맞췄어요";
                }}
              >
                비상금 쓰기 · {g.help}번
              </Btn>
            )}
          </div>
          <label className="block rounded-3xl border-2 border-[#1B2559] bg-white px-4 pb-2 pt-3 shadow-[4px_4px_0_#1B2559]">
            <span className="flex justify-between font-semibold">
              <span>느리게</span>
              <b>공장 속도</b>
              <span>빠르게</span>
            </span>
            <input type="range" data-in="lever" aria-label="공장 속도" min={0} max={100} value={lever} onChange={(e) => setLever(+e.target.value)} className="h-11 w-full cursor-pointer touch-none accent-[#F08A24]" />
          </label>
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={out <= 0.06 ? "good" : out <= 0.4 ? "info" : "bad"} title={`여섯 달 중 ${okPct}%가 알맞았어요`}>
            {g.empty + g.full < 1 ? "비거나 넘친 때가 거의 없어요" : g.empty > g.full ? "컵이 모자란 때가 더 많았어요" : "창고가 넘친 때가 더 많았어요"}
          </Result>
          <Callout title="실제로는 이래요">결정한 뒤 회사가 바뀌기까지 시간이 걸려 미리 내다봐야 해요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>대표실 불 끄기</Btn>
        </>
      )}
    </div>
  );
}

function Row({ color, name, children }: { color: string; name: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-1 size-5 shrink-0 rounded-full border-2 border-[#1B2559]" style={{ background: color }} aria-hidden />
      <p>
        <b className="block">{name}</b>
        {children}
      </p>
    </div>
  );
}
