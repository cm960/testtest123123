import { useMemo, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { bestRoute, blocks, dayOf, depot, keepsRules, km, routeBlocks, type Spot } from "./data";
import { Guide } from "./Guide";

type P = { x: number; y: number };

function pathPoints(stops: Spot[], ids: string[]) {
  const pts: P[] = [depot];
  let at: P = depot;
  for (const id of ids) {
    const s = stops.find((x) => x.id === id)!;
    pts.push({ x: s.x, y: at.y }, { x: s.x, y: s.y });
    at = s;
  }
  return pts.map((p) => `${p.x},${p.y}`).join(" ");
}

export default function Route({ change, note, done, mem }: StageProps) {
  const [order, setOrder] = useState<string[]>([]);
  const [confirmed, setConfirmed] = useState(false);
  const day = useMemo(() => dayOf(mem), [mem]);
  const stops = day.stops;
  const byId = (id: string) => stops.find((x) => x.id === id)!;
  const best = useMemo(() => bestRoute(stops), [stops]);
  const full = order.length === stops.length;
  const len = routeBlocks(stops, order);

  const tap = (id: string) => {
    if (confirmed) return;
    // 이미 고른 집을 다시 누르면 취소
    if (order.includes(id)) return setOrder(order.filter((x) => x !== id));
    setOrder([...order, id]);
  };

  /** 지금 서 있는 곳(마지막으로 고른 집 또는 대리점)에서 그 집까지 거리 */
  const last: P = order.length ? byId(order[order.length - 1]) : depot;
  const hop = (s: Spot) => blocks(last, s);

  const confirm = () => {
    setConfirmed(true);
    mem.route = order;
    mem.routeKm = len * 0.5;
    const extra = len - best.blocks;
    const freshOk = order.indexOf("fresh") < 2;
    const lateOk = order[order.length - 1] === "late";
    change({ hp: -2 });
    if (!freshOk) {
      change({ perf: -6 });
      note("bad", "오전 10시 전에 가야 할 신선식품을 앞쪽 순서에 넣지 않았어요.");
    }
    if (!lateOk) {
      change({ perf: -6 });
      note("bad", "오후 2시 이후에만 받을 수 있는 집을 마지막에 두지 않았어요.");
    }
    if (extra === 0) {
      change({ perf: 8 });
      note("good", "조건을 지키면서 가장 짧은 배송 길을 짰어요.");
    } else if (extra <= 3) {
      change({ perf: 4 });
      if (freshOk && lateOk) note("good", "조건을 지키면서 꽤 짧은 배송 길을 짰어요.");
    } else {
      change({ perf: -Math.min(8, extra), stress: 3 });
      note("bad", `가장 짧은 길보다 ${km(extra)}km를 더 돌았어요.`);
    }
  };

  const extra = len - best.blocks;
  const ok = keepsRules(order);

  return (
    <div className="flex flex-col gap-4">
      <Guide goal="시간 약속을 지키면서 되도록 짧은 길로" day={day} />
      <Panel className="p-2 sm:p-3">
        <svg viewBox="-0.7 -0.7 9.4 7.4" className="w-full" role="img" aria-label="배송 구역 지도">
          <rect x="-0.7" y="-0.7" width="9.4" height="7.4" fill="#C9D2E6" rx="0.3" />
          {Array.from({ length: 8 * 6 }, (_, k) => {
            const x = k % 8;
            const y = Math.floor(k / 8);
            return <rect key={k} x={x + 0.13} y={y + 0.13} width={0.74} height={0.74} rx={0.1} fill={(x + y) % 3 === 0 ? "#BFE5C2" : "#F4F6FB"} />;
          })}
          {confirmed && <polyline points={pathPoints(stops, best.ids)} fill="none" stroke="#1E8E55" strokeWidth={0.08} strokeDasharray="0.18 0.14" strokeLinejoin="round" />}
          {order.length > 0 && <polyline points={pathPoints(stops, order)} fill="none" stroke="#3A7BFF" strokeWidth={0.13} strokeLinejoin="round" strokeLinecap="round" />}
          <g>
            <circle cx={depot.x} cy={depot.y} r={0.42} fill="#1B2559" />
            <text x={depot.x} y={depot.y + 0.15} fontSize={0.42} textAnchor="middle">🏢</text>
          </g>
          {stops.map((s) => {
            const n = order.indexOf(s.id);
            return (
              <g key={s.id} onClick={() => tap(s.id)} className="cursor-pointer">
                <circle cx={s.x} cy={s.y} r={0.42} fill={n > -1 ? "#3A7BFF" : "#fff"} stroke="#1B2559" strokeWidth={0.07} />
                <text x={s.x} y={s.y + 0.15} fontSize={0.42} textAnchor="middle">{s.emoji}</text>
                {n > -1 && (
                  <>
                    <circle cx={s.x + 0.36} cy={s.y - 0.36} r={0.22} fill="#1B2559" />
                    <text x={s.x + 0.36} y={s.y - 0.28} fontSize={0.26} fill="#fff" textAnchor="middle" fontWeight="bold">{n + 1}</text>
                  </>
                )}
              </g>
            );
          })}
        </svg>
        <p className="mt-1 px-1 text-xs text-[#1B2559]/70">🏢 대리점에서 출발 · 한 칸 = 0.5km · 지금 있는 곳에서 가까운 집에 '가까움' 표시{confirmed && " · 초록 점선 = 가장 짧은 길"}</p>
      </Panel>

      <div className="grid gap-2 sm:grid-cols-2">
        {stops.map((s) => {
          const n = order.indexOf(s.id);
          const h = hop(s);
          const nearest = n < 0 && !confirmed && !full && h === Math.min(...stops.filter((x) => !order.includes(x.id)).map(hop));
          return (
            <Btn key={s.id} tone={n > -1 ? "on" : "plain"} onClick={() => tap(s.id)} disabled={confirmed && n < 0} aria-pressed={n > -1} className="flex items-center gap-3 px-3 py-2 text-left">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border-2 border-current text-sm font-bold">{n > -1 ? n + 1 : s.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block">{s.name}</span>
                {s.tag && <span className="block text-xs font-semibold opacity-80">{s.tag}</span>}
              </span>
              {n < 0 && !confirmed && (
                <span className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums ${nearest ? "border-[#1E8E55] bg-[#BDEBC8] text-[#145C38]" : "border-current opacity-60"}`}>
                  {nearest && "가까움 · "}+{km(h)}km
                </span>
              )}
              {n > -1 && !confirmed && <span className="shrink-0 text-xs opacity-70">다시 누르면 취소</span>}
            </Btn>
          );
        })}
      </div>

      <p className="text-sm font-semibold">
        지금 고른 길: {km(len)}km {order.length < stops.length && `· ${stops.length - order.length}곳 더 골라요`}
      </p>

      {!confirmed ? (
        <div className="flex flex-wrap justify-end gap-3">
          <Btn onClick={() => setOrder([])} disabled={!order.length}>
            다시 짜기
          </Btn>
          <Btn tone="primary" onClick={confirm} disabled={!full}>
            이 길로 정하기
          </Btn>
        </div>
      ) : (
        <>
          <Result tone={ok && extra <= 3 ? "good" : ok ? "info" : "bad"} title={extra === 0 ? "가장 짧은 길이에요!" : `가장 짧은 길보다 ${km(extra)}km 길어요`} emoji="🗺️">
            내 길 {km(len)}km · 가장 짧은 길 {km(best.blocks)}km
          </Result>
          <Callout tone={ok ? "good" : "bad"}>
            {order.indexOf("fresh") < 2 ? "신선식품은 앞쪽에 넣었어요. " : "신선식품이 늦게 도착할 것 같아요. "}
            {order[order.length - 1] === "late" ? "오후 2시 집도 마지막으로 잘 미뤘어요." : "오후 2시 집에 너무 일찍 가면 아무도 없어요."}
          </Callout>
          <p className="text-sm text-[#1B2559]/70">가장 짧은 길: {best.ids.map((id) => byId(id).name.split(" ").slice(-1)[0]).join(" → ")}</p>
          <Btn tone="primary" onClick={done} className="self-end">
            배송 출발
          </Btn>
        </>
      )}
    </div>
  );
}
