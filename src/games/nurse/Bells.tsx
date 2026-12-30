import { useEffect, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Guide } from "./Parts";
import { todayOf } from "./data";

type Call = { text: string; urgent: boolean };
type Ring = Call & { left: number; max: number };

const urgentCalls: Call[] = [
  { text: "숨이 차요", urgent: true },
  { text: "일어나다 휘청했어요", urgent: true },
  { text: "가슴이 답답해요", urgent: true },
  { text: "주사 자리에서 피가 나요", urgent: true },
  { text: "아버지가 불러도 대답이 없어요", urgent: true },
];
const calmCalls: Call[] = [
  { text: "물 좀 갖다주세요", urgent: false },
  { text: "베개 하나 더 주세요", urgent: false },
  { text: "텔레비전이 안 나와요", urgent: false },
  { text: "퇴원은 언제 해요?", urgent: false },
  { text: "이불이 얇아요", urgent: false },
  { text: "면회 시간이 언제예요?", urgent: false },
  { text: "창문 좀 닫아 주세요", urgent: false },
];

const ROOMS = 6;
const SECONDS = 45;
const URGENT_WAIT = 9;
const CALM_WAIT = 19;
const CARE = 2.8; // 한 병실을 돌보는 시간(초)

export default function Bells({ stats, change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const tired = useRef(stats.hp < 30).current;
  const g = useRef({
    t: 0,
    spawn: 0.5,
    rooms: Array<Ring | null>(ROOMS).fill(null),
    at: -1,
    care: 0,
    helped: 0,
    lateUrgent: 0,
    lateCalm: 0,
    wrongFirst: 0,
    dropped: 0,
    urgent: shuffle(urgentCalls),
    calm: shuffle(calmCalls),
    n: 0,
  }).current;
  const [, draw] = useState(0);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [msg, setMsg] = useState("");
  const over = useRef(false);

  const finish = () => {
    if (over.current) return;
    over.current = true;
    change({ hp: -10, stress: g.lateUrgent ? 8 : 4, perf: g.lateUrgent ? -6 * g.lateUrgent : g.lateCalm ? 3 : 6 });
    if (g.lateUrgent) note("bad", `급한 호출 ${g.lateUrgent}번에 늦었어요.`);
    else note("good", "급한 호출에 모두 제때 갔어요.");
    if (g.dropped) note("hard", "급한 환자 때문에 하던 일을 놓았어요.");
    if (g.wrongFirst) note("bad", "급한 환자를 두고 다른 병실에 먼저 갔어요.");
    note("hard", "여러 병실이 한꺼번에 불렀어요.");
    setPhase("end");
  };

  const loseUrgent = (heard: number) => {
    g.rooms.forEach((r, i) => {
      if (!r?.urgent || i === g.at || r.max - r.left < heard) return;
      g.rooms[i] = null;
      g.lateUrgent++;
      g.wrongFirst++;
      setMsg(`급한 ${i + 1}호실을 놓쳐 동료가 달려갔어요`);
    });
  };

  useEffect(() => {
    if (phase !== "run") return;
    const dt = 0.1;
    const timer = window.setInterval(() => {
      g.t = Math.round((g.t + dt) * 10) / 10;
      const outOfTime = g.t >= SECONDS;
      if (g.at >= 0) {
        g.care -= dt;
        if (g.care <= 0 || outOfTime) {
          // 급한 벨을 듣고도 급하지 않은 일을 끝냈다면 급한 곳은 놓친다
          if (!g.rooms[g.at]!.urgent) loseUrgent(3);
          g.rooms[g.at] = null;
          g.at = -1;
          g.helped++;
        }
      }
      g.rooms.forEach((r, i) => {
        if (!r || i === g.at) return;
        r.left -= dt;
        if (r.left > 0 && !outOfTime) return;
        if (r.urgent) g.lateUrgent++;
        else g.lateCalm++;
        setMsg(r.urgent ? `${i + 1}호실은 동료가 달려갔어요` : `${i + 1}호실 환자가 기다리다 벨을 껐어요`);
        g.rooms[i] = null;
      });
      if (outOfTime) return finish();

      g.spawn -= dt;
      const free = shuffle(g.rooms.map((r, i) => (r ? -1 : i)).filter((i) => i >= 0));
      if (g.spawn <= 0 && free.length && g.t < SECONDS - 5) {
        // 세 번에 한 번은 급한 호출, 가끔 두 곳이 함께 울린다
        const count = g.n % 3 === 1 ? 2 : 1;
        free.slice(0, count).forEach((room, k) => {
          const urgent = g.n % 3 === 1 && k === 0;
          const pool = urgent ? g.urgent : g.calm;
          const call = pool.shift()!;
          pool.push(call);
          const max = urgent ? URGENT_WAIT : CALM_WAIT;
          g.rooms[room] = { ...call, left: max, max };
        });
        g.n++;
        g.spawn = day.every;
      }
      draw((n) => n + 1);
    }, 100);
    return () => window.clearInterval(timer);
  });

  /** 돌보는 중에도 급한 벨이면 하던 일을 놓고 갈 수 있다 */
  const canGo = (i: number) => {
    const r = g.rooms[i];
    if (!r || g.at === i) return false;
    return g.at < 0 || (r.urgent && !g.rooms[g.at]?.urgent);
  };

  const go = (i: number) => {
    const r = g.rooms[i];
    if (phase !== "run" || !r || !canGo(i)) return;
    let said = "";
    if (g.at >= 0) {
      said = `${g.at + 1}호실 일은 놓고 왔어요`;
      g.rooms[g.at] = null;
      g.dropped++;
    }
    g.at = i;
    g.care = CARE * (tired ? 1.25 : 1);
    setMsg(said);
    if (!r.urgent) loseUrgent(0);
    draw((n) => n + 1);
  };

  if (phase === "end")
    return (
      <div className="flex flex-col gap-4">
        <Result tone={g.lateUrgent ? "bad" : g.lateCalm ? "info" : "good"} title={`${g.helped}번 도와줬어요`}>
          {g.lateUrgent ? `급한 호출 ${g.lateUrgent}번에 늦었어요` : g.lateCalm ? `급한 곳은 다 갔고, ${g.lateCalm}곳은 못 갔어요` : "놓친 호출이 없어요"}
          {g.dropped > 0 && ` · 놓고 온 일 ${g.dropped}개`}
        </Result>
        <Callout title="실제로는 이래요">벨이 울린 순서보다 누가 더 위험한지를 먼저 봐요.</Callout>
        <Btn tone="primary" className="self-end" onClick={done}>
          간호사실로 돌아가기
        </Btn>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="급한 병실부터 가요." />
      <div className="flex items-center justify-between font-semibold">
        <span role="status">{msg || (g.at >= 0 ? `${g.at + 1}호실에서 돌보는 중` : "복도")}</span>
        <span className="font-display text-2xl tabular-nums">{Math.max(0, Math.ceil(SECONDS - g.t))}초</span>
      </div>
      <div className="grid grid-cols-2 gap-3 rounded-3xl border-2 border-[#1B2559] bg-[#DDF1F3] p-3 shadow-[4px_4px_0_#1B2559] sm:grid-cols-3">
        {g.rooms.map((r, i) => {
          const here = g.at === i;
          const ratio = here ? 1 - g.care / (CARE * (tired ? 1.25 : 1)) : r ? r.left / r.max : 0;
          return (
            <button
              key={i}
              type="button"
              onClick={() => go(i)}
              disabled={!canGo(i)}
              data-ring={r ? (r.urgent ? "urgent" : "calm") : "none"}
              className={`flex h-36 flex-col rounded-2xl border-2 border-[#1B2559] p-3 text-left focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${here ? "bg-[#CDEFDC]" : r ? "bg-[#FFF6D6] shadow-[3px_3px_0_#1B2559]" : "bg-white"} ${r && !here && !canGo(i) ? "cursor-wait" : ""}`}
            >
              <span className="flex w-full items-center justify-between">
                <span className="font-display text-lg">{i + 1}호실</span>
                <span className={`size-4 rounded-full border-2 border-[#1B2559] ${r && !here ? "bg-[#E0412E]" : "bg-white"}`} aria-hidden />
              </span>
              <span className="mt-1 flex-1 font-semibold leading-snug">{r?.text}</span>
              {r && (
                <span className="block h-3 w-full overflow-hidden rounded-full border-2 border-[#1B2559] bg-white" aria-hidden>
                  <span className="block h-full" style={{ width: `${Math.max(0, ratio * 100)}%`, background: here ? "#1E8E55" : ratio < 0.35 ? "#E0412E" : "#E09B00" }} />
                </span>
              )}
            </button>
          );
        })}
      </div>
      {phase === "ready" && (
        <>
          <p className="font-semibold">벨이 울린 병실을 눌러요. 급한 벨을 두고 다른 병실에 가면 급한 환자를 놓쳐요.</p>
          <Btn tone="primary" className="self-center px-10 text-lg" onClick={() => setPhase("run")}>
            복도로 나가기
          </Btn>
        </>
      )}
    </div>
  );
}
