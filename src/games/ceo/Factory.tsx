import { useMemo, useRef, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Guide, TimeBar, todayOf, useFrame } from "./Parts";

const LIMIT = 48;
const MONTH = LIMIT / 6;
const LOW = 15;
const HIGH = 85;
const PAST = 8;
const NEXT = 11;
const NOW = (PAST / (PAST + NEXT)) * 100;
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
  const [, draw] = useState(0);
  const g = useRef({ t: 0, make: 50, stock: 50, empty: 0, full: 0, past: [] as [number, number][], msg: "", help: Math.min(2, Number(mem.saved ?? 0)) }).current;

  const finish = () => {
    setPhase("end");
    const out = (g.empty + g.full) / LIMIT;
    change({ perf: out <= 0.06 ? 12 : out <= 0.2 ? 6 : out <= 0.4 ? -3 : -10, hp: -6 - day.hp, stress: out <= 0.2 ? 4 : 9 });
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
    g.past.push([g.t, g.make]);
    if (g.past[0][0] < g.t - PAST - 0.5) g.past.shift();
    for (const s of plan.shocks) if (was < s.at && g.t >= s.at) g.msg = s.text;
    if (g.t >= LIMIT) return finish();
    draw((n) => n + 1);
  });

  const x = (t: number) => ((t - g.t + PAST) / (PAST + NEXT)) * 100;
  const y = (v: number) => 48 - v * 0.46;
  const line = (from: number, to: number) => {
    let s = "";
    for (let t = from; t <= to + 0.01; t += 0.25) s += `${s ? "L" : "M"}${x(t).toFixed(2)} ${y(want(t, g.t)).toFixed(2)}`;
    return s;
  };
  const state = g.stock < LOW ? "컵이 모자라요" : g.stock > HIGH ? "창고가 넘쳐요" : "알맞아요";
  const out = (g.empty + g.full) / LIMIT;
  const okPct = Math.round((1 - out) * 100);
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="창고가 비거나 넘치지 않게 공장 속도를 맞춰요." />
      {phase !== "end" && (
        <>
          {phase === "run" && <Board><TimeBar left={LIMIT - g.t} total={LIMIT} /></Board>}
          <div className="grid gap-3 sm:grid-cols-[1.5fr_1fr]" data-sim={JSON.stringify({ want: Math.round(want(g.t + 1.2, g.t)), stock: Math.round(g.stock) })}>
            <div className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-white">
              <div className="flex flex-wrap justify-between gap-x-3 px-3 pt-2 text-sm font-semibold">
                <span>{Math.min(6, Math.floor(g.t / MONTH) + 1)}번째 달</span>
                <span className="flex gap-3">
                  <span className="text-[#1D5FD6]">● 주문</span>
                  <span className="text-[#B85A00]">● 만드는 컵</span>
                </span>
              </div>
              <svg viewBox="0 0 100 50" className="block w-full" aria-hidden>
                <rect x={NOW} width={100 - NOW} height={50} fill="#E6ECF5" />
                <path d="M0 13 H100 M0 25 H100 M0 37 H100" stroke="#1B2559" strokeOpacity={0.1} strokeWidth={0.4} />
                <path d={line(Math.max(0, g.t - PAST), g.t)} fill="none" stroke="#3A7BFF" strokeWidth={1.6} strokeLinejoin="round" />
                <path d={line(g.t, g.t + NEXT)} fill="none" stroke="#3A7BFF" strokeWidth={1.4} strokeDasharray="2.4 1.6" />
                <path d={g.past.map(([t, v], k) => `${k ? "L" : "M"}${x(t).toFixed(2)} ${y(v).toFixed(2)}`).join("")} fill="none" stroke="#F08A24" strokeWidth={1.6} strokeLinejoin="round" />
                <path d={`M${NOW} 0 V50`} stroke="#1B2559" strokeWidth={0.6} />
                <circle cx={NOW} cy={y(g.make)} r={2} fill="#F08A24" stroke="#1B2559" strokeWidth={0.7} />
                <text x={98} y={6} textAnchor="end" fontSize={4} fontWeight={700} fill="#1B2559">예상</text>
              </svg>
            </div>
            <div className={`rounded-3xl border-2 border-[#1B2559] p-3 transition-colors ${state === "알맞아요" ? "bg-[#E3F7EC]" : "bg-[#FFD9D2]"}`}>
              <div className="flex items-center justify-between text-sm font-semibold sm:block">
                <div className="sm:flex sm:justify-between">
                  <span className="block">창고</span>
                  <span className="block">{state}</span>
                </div>
                <svg viewBox="0 0 100 46" className="block w-32 sm:mt-1 sm:w-full" aria-hidden stroke="#1B2559" strokeLinejoin="round">
                <path d="M2 45 V12 L50 2 L98 12 V45 Z" fill="#fff" strokeWidth={1.6} />
                {Array.from({ length: 20 }, (_, i) => {
                  const c = i % 10;
                  const r = Math.floor(i / 10);
                  // 왼쪽부터 두 칸씩 쌓는다
                  const k = c * 2 + r;
                  return k < Math.round(g.stock / 5) ? <rect key={i} x={6 + c * 9} y={31 - r * 13} width={7.4} height={12} rx={1} fill="#D9A566" strokeWidth={1} /> : null;
                })}
                </svg>
              </div>
              <div className="relative mt-2 h-4 overflow-hidden rounded-full border-2 border-[#1B2559] bg-[#FF9C8D]" aria-hidden>
                <span className="absolute inset-y-0 bg-[#8ADBA9]" style={{ left: `${LOW}%`, width: `${HIGH - LOW}%` }} />
                <span className="absolute inset-y-0 w-1.5 -translate-x-1/2 bg-[#1B2559]" style={{ left: `${g.stock}%` }} />
              </div>
            </div>
          </div>
          <div className="flex min-h-12 items-center justify-between gap-3">
            <p role="status" className="font-semibold">{g.msg || "공장은 조금 늦게 따라와요"}</p>
            {phase === "run" && g.help > 0 && (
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
          {phase === "ready" && (
            <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>공장 돌리기</Btn>
          )}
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
