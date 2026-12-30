import { useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";

export const LOW = 15;
export const HIGH = 85;
const PAST = 8;
const NEXT = 11;
const U = 100 / (PAST + NEXT);
const NOW = PAST * U;
export const STEP = 0.2;
export type Frame = { t: number; make: number; stock: number };
/** hist: 0초부터 STEP마다 적어 둔 공장 속도 */
export type Painter = { paint: (f: Frame, hist: number[]) => void };
export const stateOf = (stock: number) => (stock < LOW ? "모자라요" : stock > HIGH ? "넘쳐요" : "알맞아요");
const y = (v: number) => 48 - v * 0.46;

/**
 * 주문 그래프와 창고. 끊기지 않게 그래프는 전체를 한 번만 그려 두고,
 * 매 순간에는 paint가 옆으로 밀기만 한다(React를 거치지 않음).
 */
export function Scene({ ref, want, version, limit, focus, news }: {
  ref: Ref<Painter>;
  want: (t: number) => number;
  /** 주문 예상이 바뀌면 올린다 */
  version: number;
  limit: number;
  focus?: "chart" | "store";
  /** 주문이 갑자기 바뀐 이유. version이 오를 때마다 그래프 가운데에 떴다가 사라진다 */
  news?: { text: string; up: boolean };
}) {
  const wide = (PAST + limit + NEXT) * U;
  const root = useRef<HTMLDivElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const made = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const pin = useRef<HTMLSpanElement>(null);
  const last = useRef(-1);
  const [boxes, setBoxes] = useState(10);
  const [state, setState] = useState("알맞아요");

  const order = useMemo(() => {
    let s = "";
    for (let t = 0; t <= limit + NEXT; t += 0.25) s += `${s ? "L" : "M"}${((t + PAST) * U).toFixed(2)} ${y(want(t)).toFixed(2)}`;
    return s;
    // want는 version이 바뀔 때만 달라진다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [version, limit]);

  useImperativeHandle(ref, () => ({
    paint: (f, hist) => {
      strip.current!.style.transform = `translate3d(${(-(f.t * U) / wide) * 100}%, 0, 0)`;
      dot.current!.style.transform = `translate3d(0, ${(y(f.make) / 50) * 100}%, 0)`;
      pin.current!.style.transform = `translate3d(${f.stock}%, 0, 0)`;
      const n = Math.floor(f.t / STEP);
      if (n === last.current) return;
      last.current = n;
      const from = Math.max(0, n - Math.ceil(PAST / STEP) - 1);
      let s = "";
      for (let i = from; i <= n && i < hist.length; i++) s += `${s ? "L" : "M"}${((i * STEP + PAST) * U).toFixed(2)} ${y(hist[i]).toFixed(2)}`;
      made.current!.setAttribute("d", s);
      root.current!.dataset.sim = JSON.stringify({ want: Math.round(want(f.t + 1.2)), stock: Math.round(f.stock) });
      setBoxes(Math.round(f.stock / 5));
      setState(stateOf(f.stock));
    },
  }));

  const ring = "outline-4 outline-offset-2 outline-[#FFC93C]";
  return (
    <div ref={root} className="grid gap-3 sm:grid-cols-[1.5fr_1fr]" data-sim="">
      <div className={`rounded-3xl border-2 border-[#1B2559] bg-white ${focus === "chart" ? ring : ""}`}>
        <div className="flex flex-wrap justify-between gap-x-3 px-3 py-1.5 text-sm font-semibold">
          <span className="text-[#1D5FD6]">● 들어오는 주문</span>
          <span className="text-[#B85A00]">● 만드는 컵</span>
        </div>
        <div className="relative aspect-[2/1] overflow-hidden rounded-b-[1.4rem]" aria-hidden>
          <div ref={strip} className="absolute inset-y-0 left-0 will-change-transform" style={{ width: `${wide}%` }}>
            <svg viewBox={`0 0 ${wide} 50`} className="block size-full">
              <path d={`M0 13 H${wide} M0 25 H${wide} M0 37 H${wide}`} stroke="#1B2559" strokeOpacity={0.1} strokeWidth={0.4} />
              <path d={order} fill="none" stroke="#3A7BFF" strokeWidth={1.6} strokeLinejoin="round" />
              <path ref={made} fill="none" stroke="#F08A24" strokeWidth={1.6} strokeLinejoin="round" />
            </svg>
          </div>
          <div className="absolute inset-y-0 right-0 border-l-2 border-[#1B2559] bg-[#D5DEEC]/55" style={{ left: `${NOW}%` }}>
            <span className="absolute left-1.5 top-1 text-xs font-bold">지금</span>
            <span className="absolute right-2 top-1 text-xs font-bold">앞으로의 예상</span>
          </div>
          <span ref={dot} className="absolute inset-y-0 w-0" style={{ left: `${NOW}%` }}>
            <span className="absolute -left-2 -top-2 size-4 rounded-full border-2 border-[#1B2559] bg-[#F08A24]" />
          </span>
          {news && (
            <div key={version} className="ceo-news pointer-events-none absolute inset-0 flex items-center justify-center px-4">
              <p className={`font-display rounded-2xl border-2 border-[#1B2559] px-4 py-2 text-center text-xl leading-snug shadow-[3px_3px_0_#1B2559] sm:text-2xl ${news.up ? "bg-[#FFC93C]" : "bg-[#FFB3A7]"}`}>{news.text}</p>
            </div>
          )}
        </div>
      </div>
      <div className={`rounded-3xl border-2 border-[#1B2559] p-3 transition-colors ${state === "알맞아요" ? "bg-[#E3F7EC]" : "bg-[#FFD9D2]"} ${focus === "store" ? ring : ""}`}>
        <div className="flex items-center justify-between text-sm font-semibold sm:block">
          <div className="sm:flex sm:justify-between">
            <span className="block">창고</span>
            <span className="block">{state}</span>
          </div>
          <Store boxes={boxes} />
        </div>
        <div className="relative mt-2 h-4 overflow-hidden rounded-full border-2 border-[#1B2559] bg-[#FF9C8D]" aria-hidden>
          <span className="absolute inset-y-0 bg-[#8ADBA9]" style={{ left: `${LOW}%`, width: `${HIGH - LOW}%` }} />
          <span ref={pin} className="absolute inset-0">
            <span className="absolute inset-y-0 -left-0.5 w-1.5 bg-[#1B2559]" />
          </span>
        </div>
      </div>
    </div>
  );
}

function Store({ boxes }: { boxes: number }) {
  return (
    <svg viewBox="0 0 100 46" className="block w-32 sm:mt-1 sm:w-full" aria-hidden stroke="#1B2559" strokeLinejoin="round">
      <path d="M2 45 V12 L50 2 L98 12 V45 Z" fill="#fff" strokeWidth={1.6} />
      {/* 왼쪽부터 두 칸씩 쌓는다 */}
      {Array.from({ length: Math.min(20, boxes) }, (_, k) => (
        <rect key={k} x={6 + Math.floor(k / 2) * 9} y={31 - (k % 2) * 13} width={7.4} height={12} rx={1} fill="#D9A566" strokeWidth={1} />
      ))}
    </svg>
  );
}
