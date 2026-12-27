import { useEffect, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, Who } from "./Parts";
import { patientsOf } from "./data";

const TAPS = 10;

/** 손목 위에서 실제 맥박 빠르기로 뛰는 자리 */
function Wrist({ bpm }: { bpm: number }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let off = 0;
    const t = window.setInterval(() => {
      setOn(true);
      off = window.setTimeout(() => setOn(false), 150);
    }, 60000 / bpm);
    return () => {
      window.clearInterval(t);
      window.clearTimeout(off);
    };
  }, [bpm]);
  return (
    <svg viewBox="0 -14 300 120" className="w-full" aria-hidden data-beat={on ? "1" : "0"}>
      <g fill="#FFDFC4" stroke="#1B2559" strokeWidth="3" strokeLinejoin="round">
        <rect x="205" y="8" width="52" height="19" rx="9.5" transform="rotate(-24 210 26)" />
        <rect x="236" y="30" width="56" height="17" rx="8.5" />
        <rect x="238" y="46" width="60" height="17" rx="8.5" />
        <rect x="238" y="62" width="57" height="17" rx="8.5" />
        <rect x="234" y="78" width="46" height="16" rx="8" />
        <path d="M-4 30 H178 Q196 28 210 20 Q234 22 246 32 V92 Q222 102 178 92 H-4 Z" />
      </g>
      <path d="M8 46 H150 M20 78 H140" stroke="#8FB8FF" strokeWidth="3" strokeLinecap="round" opacity=".6" />
      <rect x="52" y="26" width="26" height="70" fill="#fff" stroke="#1B2559" strokeWidth="3" />
      <circle cx="160" cy="48" r={on ? 19 : 11} fill="#E0412E" opacity={on ? 0.85 : 0.25} />
    </svg>
  );
}

export default function Vitals({ change, note, done, mem }: StageProps) {
  const list = patientsOf(mem);
  const [i, setI] = useState(0);
  const [count, setCount] = useState(0);
  const [got, setGot] = useState<number | null>(null);
  const [said, setSaid] = useState<boolean | null>(null);
  const times = useRef<number[]>([]);
  const p = list[i];
  const near = got !== null && Math.abs(got - p.pulse) <= p.pulse * 0.1;

  const tap = () => {
    if (got !== null) return;
    const now = performance.now();
    if (times.current.length && now - times.current[times.current.length - 1] > 3000) times.current = [];
    times.current.push(now);
    setCount(times.current.length);
    if (times.current.length < TAPS) return;
    const gaps = times.current.slice(1).map((t, k) => t - times.current[k]).sort((a, b) => a - b);
    const bpm = Math.round(60000 / ((gaps[4] + gaps[3] + gaps[5]) / 3));
    const ok = Math.abs(bpm - p.pulse) <= p.pulse * 0.1;
    setGot(bpm);
    change(ok ? { perf: 3, hp: -1 } : { perf: -2, hp: -1, stress: 2 });
    if (!ok) note("bad", `${p.name} 님 맥박을 잘못 쟀어요.`);
  };

  const judge = (report: boolean) => {
    setSaid(report);
    const ok = report === !!p.odd;
    change(ok ? { perf: 4 } : { perf: p.odd ? -9 : -3, stress: 4 });
    if (ok && p.odd) note("good", `${p.name} 님 이상을 바로 보고했어요.`);
    if (!ok) note("bad", p.odd ? `${p.name} 님 이상을 놓쳤어요.` : "정상 수치를 이상으로 봤어요.");
  };

  const next = () => {
    if (i + 1 >= list.length) {
      note("hard", "아침마다 환자 모두의 수치를 재야 했어요.");
      return done();
    }
    times.current = [];
    setCount(0);
    setGot(null);
    setSaid(null);
    setI(i + 1);
  };

  const right = said === !!p.odd;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="맥박을 재고, 이상한 수치를 찾아요." />
      <Panel key={i} className="slide-in">
        <Who p={p} n={i + 1} total={list.length} />
        {got === null ? (
          <div className="mx-auto mt-4 max-w-md">
            <Wrist bpm={p.pulse} />
          </div>
        ) : (
          <dl className="mt-4 grid grid-cols-3 gap-2 text-center">
            {[
              ["맥박", `${p.pulse}회`, "60~100"],
              ["체온", `${p.temp}도`, "36~37.5"],
              ["혈압", p.bp, "120/80쯤"],
            ].map(([k, v, r]) => (
              <div key={k} className="rounded-2xl border-2 border-[#1B2559] px-1 py-2">
                <dt className="text-sm font-semibold">{k}</dt>
                <dd className="font-display text-xl sm:text-2xl">{v}</dd>
                <dd className="text-xs text-[#1B2559]/70">보통 {r}</dd>
              </div>
            ))}
          </dl>
        )}
      </Panel>
      {got === null ? (
        <>
          {i === 0 && count === 0 && <p className="text-center font-semibold">빨간 점이 뛸 때마다 눌러요.</p>}
          <button
            type="button"
            onPointerDown={tap}
            onKeyDown={(e) => {
              if ((e.key === " " || e.key === "Enter") && !e.repeat) {
                e.preventDefault();
                tap();
              }
            }}
            className="touch-manipulation select-none rounded-3xl border-2 border-[#1B2559] bg-[#3A7BFF] py-7 font-display text-2xl text-white shadow-[4px_4px_0_#1B2559] active:translate-y-1 active:shadow-none focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
          >
            맥박 {count} / {TAPS}
          </button>
        </>
      ) : (
        <>
          <p className={`font-semibold ${near ? "text-[#1E8E55]" : "text-[#C22F1E]"}`}>{near ? `잘 쟀어요. 내가 잰 맥박 ${got}회` : `빗나갔어요. 내가 잰 맥박 ${got}회`}</p>
          {said === null ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <Btn onClick={() => judge(false)}>괜찮아요, 기록하기</Btn>
              <Btn onClick={() => judge(true)}>이상해요, 의사에게 알리기</Btn>
            </div>
          ) : (
            <>
              <Result tone={right ? "good" : "bad"} title={right ? "맞게 판단했어요" : p.odd ? "이상을 놓쳤어요" : "정상 수치였어요"}>
                {p.odd ?? "수치가 모두 보통 범위예요"}
              </Result>
              {i + 1 >= list.length && <Callout title="실제로는 이래요">수치 하나보다 평소와 달라졌는지가 더 중요해요.</Callout>}
              <Btn tone="primary" className="self-end" onClick={next}>
                {i + 1 >= list.length ? "수치 재기 마치기" : "다음 환자"}
              </Btn>
            </>
          )}
        </>
      )}
    </div>
  );
}
