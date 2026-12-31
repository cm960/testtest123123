import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { dayOf, depot, km, type Spot } from "./data";
import { Guide } from "./Guide";

type P = { x: number; y: number };
const ICE_EXTRA = 6; // 신선식품: 곧장 가는 시간 + 이만큼(분) 안에
const far = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
/** 두 곳 사이를 가는 데 걸리는 분 */
const leg = (a: P, b: P) => Math.max(1, Math.round(far(a, b) * 2));

/** 신선식품을 녹이지 않고 2시 집을 마지막에 들르는 가장 빠른 순서 */
function bestOrder(stops: Spot[], fresh: Spot, late: Spot, iceBudget: number) {
  let best = { min: Infinity, order: [] as Spot[] };
  const rest = stops.filter((s) => s !== late);
  const walk = (at: P, min: number, order: Spot[]) => {
    if (min >= best.min) return;
    if (order.length === rest.length) {
      const total = min + leg(at, late);
      if (total < best.min) best = { min: total, order: [...order, late] };
      return;
    }
    for (const s of rest) {
      if (order.includes(s)) continue;
      const t = min + leg(at, s);
      if (s === fresh && t >= iceBudget) continue;
      walk(s, t, [...order, s]);
    }
  };
  walk(depot, 0, []);
  return best;
}

/** 큰 지도에서 집을 누르는 순서대로 트럭이 돈다. 걸린 시간이 기록. */
export default function Route({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const stops = day.stops;
  const fresh = stops.find((s) => s.kind === "fresh")!;
  const late = stops.find((s) => s.kind === "late")!;
  const iceBudget = leg(depot, fresh) + ICE_EXTRA;
  const plan = useMemo(() => bestOrder(stops, fresh, late, iceBudget), [stops, fresh, late, iceBudget]);
  const best = plan.min;
  const goal = best + 8;

  const [order, setOrder] = useState<Spot[]>([]);
  const [pos, setPos] = useState<P>(depot);
  const [turn, setTurn] = useState(0);
  const [ms, setMs] = useState(0);
  const [min, setMin] = useState(0);
  const [dist, setDist] = useState(0);
  const [melted, setMelted] = useState(false);
  const [moving, setMoving] = useState(false);
  const [ended, setEnded] = useState(false);
  const [bubble, setBubble] = useState<{ p: P; text: string; bad: boolean } | null>(null);
  const timers = useRef<{ move?: number; bubble?: number }>({});
  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.move);
      window.clearTimeout(t.bubble);
    };
  }, []);

  const left = stops.length - order.length;
  const freshDone = order.includes(fresh);
  const iceLeft = Math.max(0, 1 - min / iceBudget);
  const extra = min - best;

  const say = (p: P, text: string, bad: boolean) => {
    setBubble({ p, text, bad });
    window.clearTimeout(timers.current.bubble);
    timers.current.bubble = window.setTimeout(() => setBubble(null), 1300);
  };

  const finish = (list: Spot[], total: number, way: number, melt: boolean) => {
    setEnded(true);
    mem.route = list.map((s) => s.id);
    mem.routeKm = way * 0.5;
    mem.freshMelted = melt;
    const over = total - best;
    const routePerf = over <= 0 ? 8 : over <= 8 ? 4 : -Math.min(8, Math.round(over / 2));
    change({ hp: -2, perf: routePerf - (melt ? 6 : 0), stress: over > 8 ? 3 : 0 });
    if (melt) note("bad", "신선식품이 가는 길에 녹았어요.");
    if (over <= 0) {
      if (!melt) note("good", "가장 빠른 길로 돌았어요.");
    } else if (over <= 8) {
      if (!melt) note("good", "꽤 빠른 길로 돌았어요.");
    } else {
      note("bad", `가장 빠른 길보다 ${over}분 더 걸렸어요.`);
    }
  };

  const go = (s: Spot) => {
    if (ended || moving || order.includes(s)) return;
    if (s === late && left > 1) return say(s, "마지막에 가요", true);
    const d = far(pos, s);
    const total = min + leg(pos, s);
    const melt = melted || (!freshDone && total >= iceBudget);
    const list = [...order, s];
    const time = 260 + d * 110;
    setTurn((Math.atan2(s.y - pos.y, s.x - pos.x) * 180) / Math.PI);
    setMs(time);
    setPos(s);
    setMoving(true);
    setBubble(null);
    timers.current.move = window.setTimeout(() => {
      setMoving(false);
      setMin(total);
      setDist(dist + d);
      setMelted(melt);
      setOrder(list);
      say(s, "띵동", false);
      if (list.length === stops.length) finish(list, total, dist + d, melt);
    }, time);
  };

  const line = (pts: P[]) => pts.map((q) => `${q.x},${q.y}`).join(" ");

  return (
    <div className="mx-auto flex w-full max-w-[680px] flex-col gap-3">
      <Guide goal={left ? `남은 집 ${left}곳` : "모두 배송"} day={day} />

      <div className="grid grid-cols-2 gap-2">
        <Hud label="⏱ 시간" value={`${min} / ${goal}분`} pct={Math.min(100, (min / goal) * 100)} color={min > goal ? "bg-[#E0412E]" : "bg-[#3A7BFF]"} />
        <Hud
          label="🧊 신선식품"
          value={melted ? (freshDone ? "녹은 채 배송" : "녹음") : freshDone ? "배송 끝" : `${Math.round(iceLeft * 100)}%`}
          pct={freshDone || melted ? 100 : iceLeft * 100}
          color={melted ? "bg-[#E0412E]" : freshDone ? "bg-[#1E8E55]" : iceLeft < 0.3 ? "bg-[#E0412E]" : "bg-[#5CC8F2]"}
        />
      </div>

      <Panel className="p-2 sm:p-3">
        <svg
          viewBox="-1 -1.1 10 8.5"
          className="w-full touch-manipulation select-none"
          role="group"
          aria-label="배송 구역 지도"
          data-map={JSON.stringify({ stops: stops.map((s) => ({ id: s.id, kind: s.kind, x: s.x, y: s.y })), best, iceBudget, bestOrder: plan.order.map((s) => s.id) })}
        >
          <rect x={-1} y={-1.1} width={10} height={8.5} rx={0.4} fill="#E3EED3" />
          {Array.from({ length: 9 }, (_, x) => <line key={`v${x}`} x1={x} y1={-0.6} x2={x} y2={6.6} stroke="#fff" strokeWidth={0.2} opacity={0.75} strokeLinecap="round" />)}
          {Array.from({ length: 7 }, (_, y) => <line key={`h${y}`} x1={-0.6} y1={y} x2={8.6} y2={y} stroke="#fff" strokeWidth={0.2} opacity={0.75} strokeLinecap="round" />)}
          {ended && <polyline points={line([depot, ...plan.order])} fill="none" stroke="#1E8E55" strokeWidth={0.12} strokeDasharray="0.3 0.22" strokeLinejoin="round" strokeLinecap="round" />}
          <polyline points={line([depot, ...order])} fill="none" stroke="#3A7BFF" strokeWidth={0.18} strokeLinejoin="round" strokeLinecap="round" opacity={0.8} />
          <rect x={depot.x - 0.5} y={depot.y - 0.5} width={1} height={1} rx={0.2} fill="#1B2559" />
          {stops.map((s) => {
            const n = order.indexOf(s);
            const isDone = n > -1;
            const locked = s === late && left > 1;
            const ice = s === fresh && !isDone;
            return (
              <g
                key={s.id}
                data-house={s.id}
                data-done={isDone ? 1 : 0}
                role="button"
                aria-label={`${s.name}${isDone ? ` ${n + 1}번째로 배송함` : ""}`}
                transform={`translate(${s.x} ${s.y})`}
                style={{ cursor: isDone || ended ? "default" : "pointer" }}
                onClick={() => go(s)}
              >
                <circle r={0.75} fill="transparent" />
                <circle r={0.58} fill={isDone ? "#3A7BFF" : "#fff"} stroke={ice ? (melted ? "#E0412E" : "#5CC8F2") : "#1B2559"} strokeWidth={ice ? 0.14 : 0.08} opacity={locked ? 0.6 : 1} />
                <text y={0.22} fontSize={0.64} textAnchor="middle" opacity={locked ? 0.6 : 1}>{s.emoji}</text>
                {isDone && (
                  <>
                    <circle cx={0.46} cy={-0.46} r={0.27} fill="#1B2559" />
                    <text x={0.46} y={-0.35} fontSize={0.32} fill="#fff" textAnchor="middle" fontWeight="bold">{n + 1}</text>
                  </>
                )}
                {locked && <text x={0.48} y={-0.3} fontSize={0.42} textAnchor="middle">🔒</text>}
                {ice && <text x={-0.48} y={-0.3} fontSize={0.42} textAnchor="middle">🧊</text>}
                {!isDone && !locked && !moving && !ended && (
                  <g style={{ pointerEvents: "none" }}>
                    <rect x={-0.52} y={0.48} width={1.04} height={0.42} rx={0.21} fill="#1B2559" />
                    <text y={0.79} fontSize={0.28} fill="#fff" textAnchor="middle" fontWeight="bold">{leg(pos, s)}분</text>
                  </g>
                )}
              </g>
            );
          })}
          <g style={{ transform: `translate(${pos.x}px, ${pos.y}px)`, transition: `transform ${ms}ms ease-in-out`, pointerEvents: "none" }}>
            <g transform={`rotate(${turn}) scale(1.5)`}>
              <rect x={-0.34} y={-0.19} width={0.68} height={0.38} rx={0.07} fill="#F4F6FB" stroke="#1B2559" strokeWidth={0.05} />
              <rect x={0.1} y={-0.19} width={0.24} height={0.38} rx={0.06} fill="#3A7BFF" stroke="#1B2559" strokeWidth={0.05} />
              <rect x={0.28} y={-0.12} width={0.06} height={0.24} fill="#DDF3FF" />
            </g>
          </g>
          {bubble && (
            <g style={{ pointerEvents: "none" }} transform={`translate(${Math.min(Math.max(bubble.p.x, 0.4), 7.6)} ${bubble.p.y < 0.5 ? bubble.p.y + 1.25 : bubble.p.y - 0.95})`}>
              <rect x={-1.25} y={-0.36} width={2.5} height={0.6} rx={0.3} fill="#fff" stroke={bubble.bad ? "#E0412E" : "#1E8E55"} strokeWidth={0.07} />
              <text y={0.07} fontSize={0.36} textAnchor="middle" fontWeight="bold" fill={bubble.bad ? "#E0412E" : "#1E8E55"}>{bubble.text}</text>
            </g>
          )}
        </svg>
        {ended && <p className="mt-1 px-1 text-sm font-bold text-[#1E8E55]">초록 점선 = 가장 빠른 길</p>}
      </Panel>

      {!ended && !order.length && !moving && <p role="status" className="text-center font-semibold">갈 집을 눌러요. 숫자는 가는 데 걸리는 시간이에요.</p>}
      {ended && (
        <>
          <Result tone={!melted && extra <= 8 ? "good" : !melted || extra <= 8 ? "info" : "bad"} title={melted ? "신선식품이 녹았어요" : extra <= 0 ? "가장 빠른 길로 돌았어요" : `가장 빠른 길보다 ${extra}분 더`} emoji="🗺️">
            내 길 {min}분 · {km(dist)}km / 가장 빠른 길 {best}분
          </Result>
          {melted && <Callout tone="bad">신선식품은 곧장 먼저 가요.</Callout>}
          <Btn tone="primary" onClick={done} className="self-end">배송 출발</Btn>
        </>
      )}
    </div>
  );
}

function Hud({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  return (
    <div className="rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2">
      <div className="flex flex-wrap justify-between gap-x-2 font-bold">
        <span className="shrink-0">{label}</span>
        <span className="tabular-nums">{value}</span>
      </div>
      <div className="mt-1 h-3 overflow-hidden rounded-full border border-[#1B2559] bg-[#EEF1F8]">
        <div className={`h-full transition-[width] duration-200 ${color}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
