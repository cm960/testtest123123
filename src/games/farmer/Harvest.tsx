import { useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide, ORANGE_RIPENESS, RED_RIPENESS, TimeBar, Tomato, todayOf, useTick } from "./Parts";

const N = 16;
const LIMIT = 40;
/** 열매 하나가 익고 다음 열매가 익기까지(초) */
const GAP = 1.9;
/** 주황색에서 빨갛게 익기까지(초) */
const TURN = 4 / 1.3;
/** 익은 뒤 물러지기까지(초) */
const HOLD = 8 / 1.3;

/** 열매가 익어 가는 동안 알맞게 익은 것만 따기. 태풍 예보면 덜 익은 것도 딴다. */
export default function Harvest({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const storm = day.name === "태풍 예보";
  const lo = storm ? ORANGE_RIPENESS : RED_RIPENESS;
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    r: Array.from({ length: N }, () => 0.1),
    first: Array.from({ length: N }, () => 0.1 + Math.random() * 0.2),
    ripeAt: shuffle(Array.from({ length: N }, (_, k) => 2 + k * GAP + Math.random() * 0.5)),
    taken: Array.from({ length: N }, () => 0 as 0 | 1 | 2), // 1=알맞게, 2=덜 익음
    t: 0,
    hint: true,
  }).current;

  /** 열매마다 차례가 달라 한꺼번에 익지 않는다 */
  const grow = () => {
    const t = g.t * day.ripen;
    g.ripeAt.forEach((at, i) => {
      if (g.taken[i]) return;
      const turn = at - TURN;
      if (t >= at) {
        g.r[i] = Math.min(1.2, RED_RIPENESS + ((1 - RED_RIPENESS) * (t - at)) / HOLD);
      } else if (t >= turn) {
        g.r[i] = ORANGE_RIPENESS + ((RED_RIPENESS - ORANGE_RIPENESS) * (t - turn)) / TURN;
      } else {
        g.r[i] = g.first[i] + ((ORANGE_RIPENESS - g.first[i]) * t) / turn;
      }
    });
  };

  const counts = () => {
    const good = g.taken.filter((x) => x === 1).length;
    const green = g.taken.filter((x) => x === 2).length;
    const rot = g.r.filter((r, i) => !g.taken[i] && r >= 1).length;
    const left = g.r.filter((r, i) => !g.taken[i] && r >= lo && r < 1).length;
    return { good, green, rot, left };
  };

  const finish = () => {
    setPhase("end");
    const c = counts();
    mem.harvest = c.good;
    const score = c.good * 2 - c.green * 3 - c.rot * 3 - (storm ? c.left * 2 : 0);
    change({ perf: score >= 20 ? 15 : score >= 10 ? 6 : -6, hp: -7 - day.hp, stress: c.rot + c.green > 3 ? 7 : 2 });
    if (c.good >= 10 && c.green === 0) note("good", "익은 열매만 골라 땄어요.");
    if (c.green >= 2) note("bad", `덜 익은 열매 ${c.green}개를 땄어요.`);
    if (c.rot >= 2) note("bad", `열매 ${c.rot}개가 너무 익어 물렀어요.`);
    if (storm && c.left >= 3) note("bad", "태풍 전에 못 거둔 열매가 있어요.");
    note("hard", "허리를 숙인 채 열매를 하나씩 땄어요.");
  };

  useTick(phase === "run", 100, () => {
    g.t += 0.1;
    grow();
    if (g.t >= LIMIT) finish();
    draw((n) => n + 1);
  });

  const tap = (i: number) => {
    if (g.taken[i] || g.r[i] >= 1) return;
    g.hint = false;
    g.taken[i] = g.r[i] >= lo ? 1 : 2;
    if (g.r.every((r, k) => g.taken[k] || r >= 1)) finish();
    draw((n) => n + 1);
  };

  if (phase === "ready")
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal={storm ? "내일 태풍. 주황색부터 다 따요" : "빨갛게 익은 것만 따요"} />
        <div className="flex items-center justify-center gap-4 rounded-2xl border-2 border-[#1B2559] bg-white p-4 shadow-[3px_3px_0_#1B2559]">
          <Legend r={0.2} text="덜 익음" />
          <Legend r={0.5} text={storm ? "따요" : "아직"} />
          <Legend r={0.75} text="따요" />
          <Legend r={1.05} text="물렀어요" />
        </div>
        <Btn tone="primary" onClick={() => {
            grow();
            setPhase("run");
          }} className="self-end">
          바구니 들기
        </Btn>
      </div>
    );

  const c = counts();

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={c.green + c.rot <= 1 && c.good >= 8 ? "good" : c.green + c.rot <= 3 ? "info" : "bad"} title={`땄어요 ${c.good} · 덜 익음 ${c.green} · 물름 ${c.rot}`} emoji="🍅" />
        <Callout title="실제로는">{storm ? "태풍 전엔 덜 익어도 거둬요. 밭에 두면 다 잃어요." : "토마토는 하루만 늦어도 물러요. 익는 순서대로 매일 따요."}</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`바구니 ${c.good}개`} />
      <TimeBar left={LIMIT - g.t} total={LIMIT} />
      {g.hint && <p className="text-sm text-[#1B2559]/70">열매를 누르면 따요. 보는 동안에도 계속 익어요.</p>}
      <div className="grid grid-cols-4 gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#DCEBC9] p-3 shadow-[4px_4px_0_#1B2559]">
        {g.r.map((r, i) => {
          const taken = g.taken[i];
          return (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              disabled={!!taken}
              aria-label={`${i + 1}번 열매`}
              className={`flex h-20 items-center justify-center rounded-xl border-2 border-[#1B2559] bg-white focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${taken ? "opacity-40" : ""}`}
            >
              {taken ? <span className="text-sm font-semibold">{taken === 1 ? "땄어요" : "덜 익음"}</span> : <Tomato r={r} size={r >= 1 ? 40 : 30 + r * 14} />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Legend({ r, text }: { r: number; text: string }) {
  return (
    <span className="flex flex-col items-center gap-1 text-sm font-semibold">
      <Tomato r={r} size={30} />
      {text}
    </span>
  );
}
