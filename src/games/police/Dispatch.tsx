import { useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

type Code = "now" | "soon" | "phone";
type Call = { text: string; code: Code; why: string };
const CODES: { id: Code; name: string; sub: string }[] = [
  { id: "now", name: "바로 출동", sub: "사람이 다칠 수 있어요" },
  { id: "soon", name: "순서대로 출동", sub: "현장은 가야 하지만 급하진 않아요" },
  { id: "phone", name: "전화로 안내", sub: "다른 기관이나 상담" },
];
const CALLS: Call[] = [
  { text: "\"옆집에서 비명이 나고 유리 깨지는 소리가 나요.\"", code: "now", why: "사람이 다치고 있을 수 있어요." },
  { text: "\"어린아이가 혼자 큰길가에서 울고 있어요.\"", code: "now", why: "아이는 차도로 나갈 수 있어요." },
  { text: "\"술 취한 사람이 가게 문을 발로 차고 있어요.\"", code: "now", why: "폭행으로 번질 수 있어요." },
  { text: "\"앞차가 비틀비틀 차선을 넘나들어요.\"", code: "now", why: "음주 의심은 사고가 나기 전에 세워요." },
  { text: "\"어젯밤 주차해 둔 차 문이 긁혀 있어요.\"", code: "soon", why: "현장은 봐야 하지만 지금 위험하진 않아요." },
  { text: "\"윗집이 밤마다 쿵쿵거려요. 지금은 조용해요.\"", code: "soon", why: "지금 위험이 없으니 순서대로 가요." },
  { text: "\"길에 지갑이 떨어져 있어서 주웠어요.\"", code: "soon", why: "지구대로 오시게 하거나 순서대로 가요." },
  { text: "\"가로등이 깜빡거려서 무서워요.\"", code: "phone", why: "시설은 구청 담당이라 연결해 드려요." },
  { text: "\"집 앞에 길고양이가 계속 울어요.\"", code: "phone", why: "경찰이 할 일이 아니라 안내만 해요." },
  { text: "\"택배가 안 왔는데 회사가 전화를 안 받아요.\"", code: "phone", why: "소비자 상담 기관을 안내해요." },
];
const PER = 12;
const CARS = [
  { id: "순찰 1", x: 18, y: 22 },
  { id: "순찰 2", x: 72, y: 30 },
  { id: "순찰 3", x: 45, y: 78 },
];

/** 112 신고를 급한 순서로 가르고, 바로 출동이면 가장 가까운 순찰차를 보낸다. */
export default function Dispatch({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const calls = useMemo(() => shuffle(CALLS).slice(0, 6), []);
  const spots = useMemo(() => calls.map(() => ({ x: 12 + Math.random() * 76, y: 12 + Math.random() * 76 })), [calls]);
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<"code" | "car" | "end">("code");
  const [right, setRight] = useState(0);
  const [carRight, setCarRight] = useState(0);
  const [carTotal, setCarTotal] = useState(0);
  const [carLate, setCarLate] = useState(0);
  const [miss, setMiss] = useState<Call[]>([]);
  const mapRef = useRef<HTMLDivElement>(null);
  const t = useRef(0);
  const [, draw] = useState(0);

  const advance = (r: number, cr: number, m: Call[], late = carLate) => {
    t.current = 0;
    if (i + 1 >= calls.length) finish(r, cr, m, late);
    else {
      setI(i + 1);
      setPhase("code");
    }
  };
  const finish = (r: number, cr: number, m: Call[], late: number) => {
    setPhase("end");
    const bad = calls.length - r + carTotal - cr;
    change({ perf: bad === 0 ? 14 : bad <= 2 ? 5 : -6, hp: -4 - Math.round(day.hp / 2), stress: bad <= 1 ? 3 : 8 });
    if (!bad) note("good", "신고를 모두 알맞게 처리했어요.");
    if (r < calls.length) {
      if (m.some((c) => c.code === "now")) note("bad", "급한 신고를 놓쳤어요.");
      else note("bad", `신고 ${calls.length - r}건을 잘못 나눴어요.`);
    }
    if (late) note("bad", `신고 ${late}건에 순찰차를 못 보냈어요.`);
    if (carTotal - cr > late) note("bad", "먼 순찰차를 보낸 적이 있어요.");
    note("hard", "전화가 끊기기 전에 판단해야 했어요.");
  };

  useTick(phase === "code" || phase === "car", 100, () => {
    t.current++;
    if (t.current >= PER * 10) {
      if (phase === "car") {
        const late = carLate + 1;
        setCarLate(late);
        advance(right, carRight, miss, late);
      } else {
        const m = [...miss, calls[i]];
        setMiss(m);
        advance(right, carRight, m);
      }
    }
    draw((n) => n + 1);
  });

  const choose = (c: Code) => {
    const ok = calls[i].code === c;
    const r = right + (ok ? 1 : 0);
    setRight(r);
    const m = ok ? miss : [...miss, calls[i]];
    if (!ok) setMiss(m);
    if (c === "now") {
      setCarTotal(carTotal + 1);
      setPhase("car");
      t.current = 0;
    } else advance(r, carRight, m);
  };
  const sendCar = (k: number) => {
    const map = mapRef.current;
    if (!map) return;
    const s = spots[i];
    const aspect = map.clientWidth / map.clientHeight;
    const dist = CARS.map((c) => Math.hypot((c.x - s.x) * aspect, c.y - s.y));
    const ok = dist[k] <= Math.min(...dist) + 0.01;
    const cr = carRight + (ok ? 1 : 0);
    setCarRight(cr);
    advance(right, cr, miss);
  };

  if (phase === "end") {
    const bad = calls.length - right + carTotal - carRight;
    return (
      <div className="flex flex-col gap-4">
        <Result tone={!bad ? "good" : bad <= 2 ? "info" : "bad"} title={`알맞게 나눔 ${right} / ${calls.length} · 가까운 차 ${carRight} / ${carTotal}`} emoji="📟">
          {carLate ? `순찰차를 못 보낸 신고 ${carLate}건` : null}
        </Result>
        {miss.slice(0, 2).map((c) => (
          <Callout key={c.text} tone="bad" title={CODES.find((x) => x.id === c.code)!.name}>
            {c.text} {c.why}
          </Callout>
        ))}
        <Callout title="실제로는">112는 급한 순서대로 가요. 모두 다 가면 정말 급한 곳이 늦어요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );
  }

  const s = spots[i];
  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`신고 ${i + 1} / ${calls.length}`} />
      <TimeBar left={PER - t.current / 10} total={PER} />
      <Panel>
        <p className="text-sm font-semibold text-[#1B2559]/60">112 신고</p>
        <p className="mt-1 text-lg leading-relaxed">{calls[i].text}</p>
      </Panel>
      {phase === "code" ? (
        <div className="grid gap-2">
          {CODES.map((c) => (
            <Btn key={c.id} onClick={() => choose(c.id)} className="flex flex-col items-start text-left">
              <span className="font-bold">{c.name}</span>
              <span className="text-xs font-normal text-[#1B2559]/70">{c.sub}</span>
            </Btn>
          ))}
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <p className="text-sm text-[#1B2559]/70">가장 가까운 순찰차를 눌러요.</p>
          <div ref={mapRef} className="relative mx-auto aspect-[4/3] w-full max-w-[520px] overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#EAF0E4] shadow-[3px_3px_0_#1B2559]">
            <svg viewBox="0 0 100 75" className="absolute inset-0 h-full w-full" aria-hidden>
              <path d="M0 38 H100 M50 0 V75 M0 15 H100 M22 0 V75 M78 0 V75 M0 60 H100" stroke="#fff" strokeWidth="4" />
            </svg>
            <span className="absolute -translate-x-1/2 -translate-y-1/2 text-3xl animate-pulse" style={{ left: `${s.x}%`, top: `${s.y}%` }} aria-hidden>
              📍
            </span>
            {CARS.map((c, k) => (
              <button
                key={c.id}
                type="button"
                onClick={() => sendCar(k)}
                aria-label={c.id}
                className="absolute -translate-x-1/2 -translate-y-1/2 rounded-xl border-2 border-[#1B2559] bg-white px-2 py-1 text-sm font-semibold shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
                style={{ left: `${c.x}%`, top: `${c.y}%` }}
              >
                🚓 {c.id}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
