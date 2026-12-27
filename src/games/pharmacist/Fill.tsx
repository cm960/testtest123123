import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Guide, Pill, type PillLook } from "./Parts";

const catalog: { name: string; mg: [number, number]; look: PillLook }[] = [
  { name: "기침약", mg: [10, 20], look: { color: "#FFB66B", shape: "round" } },
  { name: "콧물약", mg: [5, 10], look: { color: "#8FC7FF", shape: "oval" } },
  { name: "위장약", mg: [20, 40], look: { color: "#FF9CB0", shape: "round" } },
  { name: "진통제", mg: [200, 400], look: { color: "#E0412E", shape: "capsule" } },
  { name: "가래약", mg: [30, 60], look: { color: "#B7E08A", shape: "oval" } },
];
const times = ["아침", "점심", "저녁"];
const plans = [[1, 1, 1], [1, 0, 1], [0, 0, 1], [1, 0, 2], [1, 1, 0]];

type Box = { id: string; name: string; mg: number; big: boolean; look: PillLook };

/** 알약을 아침·점심·저녁 봉지에 나눠 담기 → 가루약 셋으로 나누기 */
export default function Fill(props: StageProps) {
  const [powder, setPowder] = useState(false);
  return powder ? <Powder {...props} /> : <Packets {...props} next={() => setPowder(true)} />;
}

function Packets({ change, note, mem, next }: StageProps & { next: () => void }) {
  const { order, shelf } = useMemo(() => {
    const plan = shuffle(plans);
    const drugs = shuffle(catalog).slice(0, 3);
    const boxes = drugs.map((d) => d.mg.map((mg, k): Box => ({ id: d.name + mg, name: d.name, mg, big: k === 1, look: d.look })));
    return { order: boxes.map((b, k) => ({ box: pick(b), plan: plan[k] })), shelf: shuffle(boxes.flat()) };
  }, []);
  const [hand, setHand] = useState<Box | null>(null);
  const [bags, setBags] = useState<Box[][]>([[], [], []]);
  const [wrong, setWrong] = useState<number[]>([]);
  const [tries, setTries] = useState(0);
  const [ok, setOk] = useState(false);

  const put = (b: number) => {
    if (!hand || ok || bags[b].length >= 8) return;
    setBags((s) => s.map((x, k) => (k === b ? [...x, hand] : x)));
    setWrong((w) => w.filter((x) => x !== b));
  };
  const take = (b: number, at: number) => {
    setBags((s) => s.map((x, k) => (k === b ? x.filter((_, n) => n !== at) : x)));
    setWrong((w) => w.filter((x) => x !== b));
  };
  const off = order.filter((o) => shelf.some((s) => s.name === o.box.name && bags.some((bag, b) => wrong.includes(b) && bag.filter((x) => x.id === s.id).length !== (s.id === o.box.id ? o.plan[b] : 0)))).map((o) => o.box.name);
  const check = () => {
    const bad = bags.flatMap((bag, b) => {
      const same = shelf.every((s) => {
        const want = order.find((o) => o.box.id === s.id)?.plan[b] ?? 0;
        return bag.filter((x) => x.id === s.id).length === want;
      });
      return same ? [] : [b];
    });
    setWrong(bad);
    if (bad.length) {
      if (!tries) note("bad", "약을 잘못 담아 다시 나눴어요.");
      setTries(tries + 1);
      change({ perf: tries < 2 ? -2 : 0, hp: -2, stress: 3 });
    } else {
      setOk(true);
      change(tries ? { perf: 4, hp: -4 } : { perf: 7, hp: -4 });
      if (!tries) note("good", "알약을 한 번에 정확히 담았어요.");
      note("hard", "이름은 같고 양만 다른 약이 많았어요.");
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="처방대로 하루치 약을 담아요." />
      <Panel>
        <table className="w-full text-center">
          <caption className="mb-2 text-left font-bold">처방전</caption>
          <thead className="text-sm">
            <tr>
              <th scope="col" className="text-left font-semibold">약</th>
              {times.map((t) => <th scope="col" key={t} className="font-semibold">{t}</th>)}
            </tr>
          </thead>
          <tbody>
            {order.map(({ box, plan }) => (
              <tr key={box.id} className="border-t-2 border-[#1B2559]/10">
                <th scope="row" className="py-2 text-left font-bold tabular-nums">{box.name} {box.mg}mg</th>
                {plan.map((n, k) => <td key={k} className="tabular-nums">{n ? `${n}알` : "–"}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </Panel>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-6" role="group" aria-label="약 선반">
        {shelf.map((b) => (
          <button
            key={b.id}
            disabled={ok}
            aria-pressed={hand?.id === b.id}
            onClick={() => setHand(b)}
            className={`flex flex-col items-center rounded-2xl border-2 border-[#1B2559] px-1 py-2 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${hand?.id === b.id ? "bg-[#1B2559] text-white" : "bg-white"}`}
          >
            <span className="grid size-10 place-items-center rounded-full bg-[#EEF4FF]"><Pill look={b.look} big={b.big} className="size-9" /></span>
            <span className="mt-1 text-sm">{b.name}</span>
            <span className="text-sm tabular-nums">{b.mg}mg</span>
          </button>
        ))}
      </div>
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {bags.map((bag, b) => (
          <div key={b} className={`flex flex-col rounded-2xl border-2 bg-white/80 ${wrong.includes(b) ? "shake border-[#E0412E]" : "border-[#1B2559]"}`}>
            <p className="border-b-2 border-dashed border-[#1B2559]/40 py-1.5 text-center font-bold">{times[b]}</p>
            <div className="flex min-h-28 flex-wrap content-start justify-center gap-0.5 p-1.5">
              {bag.map((x, n) => (
                <button key={n} disabled={ok} onClick={() => take(b, n)} aria-label={`${times[b]} 봉지에서 ${x.name} ${x.mg}mg 빼기`} className="rounded-full focus-visible:outline-3 focus-visible:outline-[#3A7BFF]">
                  <Pill look={x.look} big={x.big} className="size-10" />
                </button>
              ))}
            </div>
            <button disabled={!hand || ok || bag.length >= 8} onClick={() => put(b)} aria-label={`${times[b]} 봉지에 넣기`} className="rounded-b-[14px] border-t-2 border-[#1B2559] bg-[#A5E37A] py-3 font-bold focus-visible:outline-3 focus-visible:outline-[#3A7BFF] disabled:bg-[#E8ECF5] disabled:text-[#1B2559]/50">
              넣기
            </button>
          </div>
        ))}
      </div>
      {!ok && !wrong.length && !bags.flat().length && <p className="font-semibold">선반에서 약을 고르고 봉지에 넣어요. 잘못 넣은 알은 눌러서 빼요.</p>}
      {wrong.length > 0 && <Result tone="bad" title={`${wrong.map((b) => times[b]).join(", ")} 봉지가 달라요`}>{off.join(", ")}의 양(mg)과 개수를 다시 보세요.</Result>}
      {ok ? (
        <>
          <Result tone="good" title="처방과 똑같아요" />
          <Btn tone="primary" className="self-end" onClick={next}>가루약 나누러 가기</Btn>
        </>
      ) : (
        <Btn tone="primary" className="self-end" disabled={!bags.flat().length} onClick={check}>처방전과 맞춰 보기</Btn>
      )}
    </div>
  );
}

const L = 20;
const R = 320;

function Powder({ change, note, done, mem }: StageProps) {
  const pile = useMemo(() => {
    const humps = [
      { c: 60 + Math.random() * 50, w: 26 + Math.random() * 16, h: 18 + Math.random() * 32 },
      { c: 150 + Math.random() * 45, w: 24 + Math.random() * 20, h: 14 + Math.random() * 36 },
      { c: 235 + Math.random() * 45, w: 26 + Math.random() * 16, h: 18 + Math.random() * 32 },
    ];
    const raw = (x: number) => (10 + humps.reduce((s, g) => s + g.h * Math.exp(-(((x - g.c) / g.w) ** 2)), 0)) * Math.min(1, Math.sqrt(Math.max(0, Math.min(x - L, R - x) / 14)));
    const xs = Array.from({ length: R - L + 1 }, (_, k) => L + k);
    const fit = Math.min(1, 43 / Math.max(...xs.map(raw)));
    const f = (x: number) => raw(x) * fit;
    const sums: number[] = [];
    xs.reduce((s, x, k) => (sums[k] = s + f(x)), 0);
    const total = sums[sums.length - 1];
    const d = "M" + [...xs.map((x) => `${x} ${(75 - f(x)).toFixed(1)}`), ...[...xs].reverse().map((x) => `${x} ${(75 + f(x)).toFixed(1)}`)].join("L") + "Z";
    return { d, upto: (x: number) => sums[Math.round(x) - L] / total };
  }, []);
  const [cut, setCut] = useState<[number, number]>([95, 245]);
  const [res, setRes] = useState<{ p: number[]; err: number } | null>(null);
  const [tries, setTries] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<0 | 1 | null>(null);
  const passed = !!res && res.err <= 11;

  const move = (k: 0 | 1, x: number) => setCut((c) => (k === 0 ? [Math.max(L + 34, Math.min(c[1] - 36, x)), c[1]] : [c[0], Math.min(R - 34, Math.max(c[0] + 36, x))]));
  const at = (e: PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    return ((e.clientX - r.left) / r.width) * 340;
  };
  const down = (e: PointerEvent) => {
    if (res) return;
    const x = at(e);
    drag.current = Math.abs(x - cut[0]) < Math.abs(x - cut[1]) ? 0 : 1;
    svg.current!.setPointerCapture(e.pointerId);
    move(drag.current, x);
  };
  const key = (k: 0 | 1) => (e: KeyboardEvent) => {
    const step = e.key === "ArrowLeft" ? -2 : e.key === "ArrowRight" ? 2 : 0;
    if (!step || res) return;
    e.preventDefault();
    move(k, cut[k] + step);
  };
  const split = () => {
    const a = pile.upto(cut[0]);
    const b = pile.upto(cut[1]);
    const raw = [a, b - a, 1 - b].map((v) => v * 100);
    const err = Math.max(...raw.map((v) => Math.abs(v - 100 / 3)));
    const p = raw.map(Math.floor);
    const rest = 100 - p[0] - p[1] - p[2];
    [0, 1, 2].sort((x, y) => (raw[y] % 1) - (raw[x] % 1)).slice(0, rest).forEach((k) => p[k]++);
    setRes({ p, err });
    if (err <= 6) {
      change({ perf: tries ? 3 : 6, hp: -2 });
      note("good", "가루약을 고르게 나눴어요.");
    } else if (err <= 11) change({ perf: 3, hp: -2 });
    else {
      change({ perf: tries < 2 ? -2 : 0, hp: -2, stress: 3 });
      if (!tries) note("bad", "가루약을 고르지 않게 나눴어요.");
      setTries(tries + 1);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="아이 가루약을 셋으로 똑같이 나눠요." />
      <Panel className="slide-in !p-2 sm:!p-4">
        <svg
          ref={svg}
          viewBox="0 0 340 158"
          className="w-full cursor-ew-resize touch-none select-none"
          onPointerDown={down}
          onPointerMove={(e) => drag.current !== null && move(drag.current, at(e))}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          <rect x="4" y="4" width="332" height="142" rx="14" fill="#DDF0CF" />
          <path d={pile.d} fill="#fff" stroke="#1B2559" strokeWidth="2" strokeLinejoin="round" />
          {([0, 1] as const).map((k) => (
            <g
              key={k}
              role="slider"
              tabIndex={0}
              aria-label={k ? "오른쪽 칼" : "왼쪽 칼"}
              aria-valuemin={L}
              aria-valuemax={R}
              aria-valuenow={Math.round(cut[k])}
              onKeyDown={key(k)}
              transform={`translate(${cut[k]} 0)`}
              className="outline-none [&:focus-visible>rect]:fill-[#3A7BFF]"
            >
              <path d="M0 10 V128" stroke="#1B2559" strokeWidth="3" strokeLinecap="round" />
              <rect x="-12" y="124" width="24" height="26" rx="7" fill="#1B2559" />
              <path d="M-4 132 v10 M4 132 v10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
            </g>
          ))}
          {res && res.p.map((v, k) => {
            const x = k === 0 ? (L + cut[0]) / 2 : k === 1 ? (cut[0] + cut[1]) / 2 : (cut[1] + R) / 2;
            return (
              <text key={k} x={x} y="26" textAnchor="middle" fontSize="15" fontWeight="700" fill="#1B2559">{v}%</text>
            );
          })}
        </svg>
      </Panel>
      {!res && !tries && <p className="font-semibold">칼 두 개를 끌어서 세 칸의 양을 맞춰요.</p>}
      {res && (
        <Result tone={res.err <= 6 ? "good" : passed ? "info" : "bad"} title={res.err <= 6 ? "고르게 나눴어요" : passed ? "조금 차이가 나요" : "양이 많이 달라요"}>
          {passed ? null : "한 번에 먹는 양이 달라져서 다시 모아야 해요."}
        </Result>
      )}
      {!res ? (
        <Btn tone="primary" className="self-end" onClick={split}>나누기</Btn>
      ) : passed ? (
        <Btn tone="primary" className="self-end" onClick={done}>조제 마치기</Btn>
      ) : (
        <Btn tone="primary" className="self-end" onClick={() => setRes(null)}>다시 나누기</Btn>
      )}
    </div>
  );
}
