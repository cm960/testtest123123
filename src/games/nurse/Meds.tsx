import { useEffect, useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, Who } from "./Parts";
import { patientsOf, type Patient } from "./data";

type Row = { k: string; want: string; got: string };
type Slip = "birth" | "med" | "dose" | "way" | "time" | null;
const slipText: Record<string, string> = {
  생년월일: "이름만 같은 다른 환자의 약이에요",
  약: "다른 약이에요",
  양: "양이 처방과 달라요",
  방법: "주는 방법이 달라요",
  시간: "지금 줄 약이 아니에요",
};

function rowsOf(p: Patient, slip: Slip): Row[] {
  const other = p.birth.slice(0, 3) + ((Number(p.birth[3]) + 4) % 10) + p.birth.slice(4);
  return [
    { k: "이름", want: p.name, got: p.name },
    { k: "생년월일", want: p.birth, got: slip === "birth" ? other : p.birth },
    { k: "약", want: p.med, got: slip === "med" ? (p.med === "혈압약" ? "위장약" : "혈압약") : p.med },
    { k: "양", want: p.dose, got: slip === "dose" ? p.wrongDose : p.dose },
    { k: "방법", want: p.way, got: slip === "way" ? (p.way === "주사" ? "먹는 약" : "주사") : p.way },
    { k: "시간", want: "오전 9시", got: slip === "time" ? "오후 9시" : "오전 9시" },
  ];
}

export default function Meds(props: StageProps) {
  const { change, note, mem } = props;
  const list = patientsOf(mem);
  const slips = useMemo(() => shuffle<Slip>([...shuffle<Slip>(["birth", "med", "dose", "way", "time"]).slice(0, 2), null]), []);
  const [i, setI] = useState(0);
  const [ans, setAns] = useState<string | null>(null);
  const [drip, setDrip] = useState(false);
  const rows = useMemo(() => rowsOf(list[i], slips[i]), [list, slips, i]);
  const bad = rows.find((r) => r.want !== r.got);
  const right = ans === (bad?.k ?? "ok");

  const choose = (k: string) => {
    if (ans) return;
    setAns(k);
    const ok = k === (bad?.k ?? "ok");
    change(ok ? { perf: 4, hp: -1 } : bad && k === "ok" ? { perf: -10, stress: 6 } : { perf: -3, stress: 3 });
    if (ok && bad) note("good", `잘못 온 약을 막았어요: ${bad.k}`);
    if (!ok) note("bad", bad && k === "ok" ? `잘못된 약을 줄 뻔했어요: ${bad.k}` : "약 봉투를 잘못 읽었어요.");
  };
  const next = () => {
    setAns(null);
    if (i + 1 >= list.length) {
      note("hard", "약 하나도 여섯 가지를 확인해야 했어요.");
      setDrip(true);
    } else setI(i + 1);
  };

  if (drip) return <Drip {...props} />;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="처방과 다른 약을 막아요." />
      <Panel key={i} className="slide-in">
        <Who p={list[i]} n={i + 1} total={list.length} />
        <div className="mt-4 grid grid-cols-[4.5rem_1fr_1fr] items-center gap-x-2 px-2 text-sm font-semibold">
          <span />
          <span>팔찌와 처방</span>
          <span>약 봉투</span>
        </div>
        <div className="mt-1 grid gap-1.5">
          {rows.map((r) => {
            const hit = ans && bad?.k === r.k;
            return (
              <button
                key={r.k}
                disabled={!!ans}
                onClick={() => choose(r.k)}
                className={`grid grid-cols-[4.5rem_1fr_1fr] items-center gap-x-2 rounded-xl border-2 px-2 py-2.5 text-left focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${hit ? "border-[#E0412E] bg-[#FFE9E5]" : ans === r.k ? "border-[#C99A00] bg-[#FFF6D6]" : "border-[#1B2559]/25 bg-white enabled:hover:border-[#1B2559]"}`}
              >
                <span className="text-sm">{r.k}</span>
                <span className="font-semibold tabular-nums">{r.want}</span>
                <span className="font-semibold tabular-nums">{r.got}</span>
              </button>
            );
          })}
        </div>
      </Panel>
      {!ans ? (
        <>
          {i === 0 && <p className="font-semibold">다른 줄이 있으면 그 줄을 눌러요.</p>}
          <Btn tone="primary" className="self-end" onClick={() => choose("ok")}>모두 같아요, 약 주기</Btn>
        </>
      ) : (
        <>
          <Result tone={right ? "good" : "bad"} title={right ? (bad ? "잘못된 약을 막았어요" : "맞는 약을 줬어요") : bad ? "다른 곳이 있었어요" : "모두 같은 약이었어요"}>
            {bad ? slipText[bad.k] : null}
          </Result>
          <Btn tone="primary" className="self-end" onClick={next}>{i + 1 >= list.length ? "수액 맞추러 가기" : "다음 환자"}</Btn>
        </>
      )}
    </div>
  );
}

/** 떨어지는 방울을 보며 조절기를 돌려 수액 속도를 맞춘다 */
function Drip({ change, note, done, mem }: StageProps) {
  const p = useMemo(() => pick(patientsOf(mem)), [mem]);
  const target = useMemo(() => pick([20, 30, 40]), []);
  const bend = useMemo(() => 0.75 + Math.random() * 0.7, []);
  const [knob, setKnob] = useState(85);
  const [y, setY] = useState(-1);
  const [gap, setGap] = useState<number | null>(null);
  const [set, setSet] = useState(false);
  const rate = knob < 2 ? 0 : 5 + 75 * Math.pow(knob / 100, bend);
  const rateRef = useRef(rate);
  rateRef.current = rate;

  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let phase = 0;
    let fell = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (rateRef.current) phase += (dt * rateRef.current) / 60;
      if (phase >= 1) {
        phase -= 1;
        if (fell) setGap((now - fell) / 1000);
        fell = now;
      }
      const since = fell ? (now - fell) / 1000 : 9;
      setY(since < 0.35 ? since / 0.35 : -1);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  const want = 60 / target;
  const off = Math.abs(rate - target) / target;
  const good = off <= 0.12;
  const fix = () => {
    setSet(true);
    change(good ? { perf: 7, hp: -2 } : { perf: off > 0.4 ? -7 : -3, hp: -2, stress: 4 });
    note(good ? "good" : "bad", good ? "수액 속도를 정확히 맞췄어요." : rate > target ? "수액을 너무 빠르게 틀었어요." : "수액을 너무 느리게 틀었어요.");
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={<>{p.name} 님 수액을 <b>{want}초에 한 방울</b>로 맞춰요.</>} />
      <Panel>
        <div className="flex items-center justify-center gap-8">
          <svg viewBox="0 0 120 230" className="h-64" aria-hidden>
            <g stroke="#1B2559" strokeWidth="3" strokeLinejoin="round">
              <path d="M24 12 H96 L92 78 Q90 92 72 92 H48 Q30 92 28 78 Z" fill="#EAF6FF" />
              <path d="M27 42 H93 L91 78 Q90 90 72 90 H48 Q30 90 29 78 Z" fill="#A9D8F5" stroke="none" />
              <path d="M60 92 V108" />
              <rect x="42" y="108" width="36" height="80" rx="10" fill="#fff" />
              <path d="M44 164 H76 V178 Q76 186 68 186 H52 Q44 186 44 178 Z" fill="#A9D8F5" stroke="none" />
              <path d="M60 188 V230" />
            </g>
            {y >= 0 && <path d="M0 -8 Q7 2 0 7 Q-7 2 0 -8 Z" fill="#3A7BFF" transform={`translate(60 ${120 + y * 42})`} />}
          </svg>
          <div className="w-32 text-center">
            <p className="text-sm font-semibold">방울 사이</p>
            <p data-testid="gap" className="font-display text-4xl tabular-nums">{gap === null ? "-" : `${gap.toFixed(1)}초`}</p>
          </div>
        </div>
        <label htmlFor="roller" className="mt-3 block font-semibold">조절기</label>
        <input id="roller" type="range" min="0" max="100" value={knob} disabled={set} onChange={(e) => setKnob(Number(e.target.value))} className="h-11 w-full accent-[#3A7BFF]" />
        <div className="flex justify-between text-sm"><span>잠금</span><span>빠르게</span></div>
      </Panel>
      {!set ? (
        <Btn tone="primary" className="self-end" onClick={fix}>이 속도로 정하기</Btn>
      ) : (
        <>
          <Result tone={good ? "good" : off > 0.4 ? "bad" : "info"} title={good ? "속도가 맞아요" : rate > target ? "너무 빨라요" : "너무 느려요"}>
            처방 1분에 {target}방울, 지금 {Math.round(rate)}방울
          </Result>
          <Callout title="실제로는 이래요">수액이 너무 빠르면 심장에 무리가 갈 수 있어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>약 카트 정리하기</Btn>
        </>
      )}
    </div>
  );
}
