import { useEffect, useMemo, useRef, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { bestRoute, blocks, dayOf, depot, km, type Spot } from "./data";
import { Guide } from "./Guide";

type P = { x: number; y: number };
const SPEED = 2.6; // 초당 칸
const ICE_EXTRA = 5; // 신선식품: 대리점에서 곧장 가는 거리 + 이만큼 안에 가야 함

/** 지도에서 집을 누르면 트럭이 그리로 달린다. 달린 거리가 곧 기록. */
export default function Route({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const stops = day.stops;
  const best = useMemo(() => bestRoute(stops), [stops]);
  const fresh = stops.find((s) => s.kind === "fresh")!;
  const iceBudget = blocks(depot, fresh) + ICE_EXTRA;
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    pos: { ...depot } as P,
    at: { ...depot } as P, // 마지막으로 선 곳
    path: [] as P[], // 남은 경유점
    target: null as Spot | null,
    traveled: 0,
    doneIds: [] as string[],
    wasted: 0, // 2시 집에 일찍 가서 헛걸음한 횟수
    bubble: null as { x: number; y: number; text: string; until: number } | null,
    flip: false,
  }).current;
  const moving = g.target !== null;
  const iceLeft = Math.max(0, 1 - g.traveled / iceBudget);
  const freshDone = g.doneIds.includes("fresh");
  const melted = !freshDone && iceLeft <= 0;

  useEffect(() => {
    if (phase !== "run") return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      let dt = (now - last) / 1000;
      last = now;
      if (g.bubble && now > g.bubble.until) g.bubble = null;
      while (dt > 0 && g.path.length) {
        const next = g.path[0];
        const dx = next.x - g.pos.x;
        const dy = next.y - g.pos.y;
        const dist = Math.abs(dx) + Math.abs(dy);
        if (dx < -0.01) g.flip = true;
        if (dx > 0.01) g.flip = false;
        const step = SPEED * dt;
        if (step >= dist) {
          g.traveled += dist;
          g.pos = { ...next };
          g.path.shift();
          dt -= dist / SPEED;
        } else {
          g.traveled += step;
          g.pos = { x: g.pos.x + Math.sign(dx) * Math.min(step, Math.abs(dx)), y: g.pos.y + (Math.abs(dx) > 0 ? 0 : Math.sign(dy) * step) };
          dt = 0;
        }
      }
      if (!g.path.length && g.target) arrive(g.target);
      draw((n) => n + 1);
    }, 40);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const arrive = (s: Spot) => {
    g.target = null;
    g.traveled = Math.round(g.traveled);
    g.at = { x: s.x, y: s.y };
    const others = stops.filter((x) => x.id !== s.id && !g.doneIds.includes(x.id)).length;
    if (s.kind === "late" && others > 0) {
      g.wasted += 1;
      g.bubble = { x: s.x, y: s.y, text: "아직 아무도 없어요", until: performance.now() + 2500 };
      return;
    }
    g.doneIds.push(s.id);
    if (g.doneIds.length === stops.length) finish();
  };

  const go = (s: Spot) => {
    if (phase !== "run" || moving || g.doneIds.includes(s.id)) return;
    g.target = s;
    g.path = [{ x: s.x, y: g.pos.y }, { x: s.x, y: s.y }];
  };

  const finish = () => {
    setPhase("end");
    const order = g.doneIds;
    mem.route = order;
    mem.routeKm = g.traveled * 0.5;
    const extra = g.traveled - best.blocks;
    change({ hp: -2 });
    if (melted) {
      change({ perf: -6 });
      note("bad", "신선식품이 가는 길에 녹았어요.");
    }
    if (g.wasted) {
      change({ perf: -6 });
      note("bad", "오후 2시 집에 일찍 가서 헛걸음했어요.");
    }
    if (extra <= 0) {
      change({ perf: 8 });
      note("good", "가장 짧은 길로 돌았어요.");
    } else if (extra <= 3) {
      change({ perf: 4 });
      if (!melted && !g.wasted) note("good", "꽤 짧은 길로 돌았어요.");
    } else {
      change({ perf: -Math.min(8, extra), stress: 3 });
      note("bad", `가장 짧은 길보다 ${km(extra)}km 더 돌았어요.`);
    }
  };

  if (phase === "ready")
    return (
      <div className="flex flex-col gap-4">
        <Guide goal="집을 눌러 트럭을 몰고, 되도록 짧게 돌기" day={day} />
        <Panel>
          <p>
            오늘 배송지 {stops.length}곳. 신선식품은 얼음이 녹기 전에, {stops.find((s) => s.kind === "late")?.name}은 오후 2시 이후에만 받아요.
          </p>
        </Panel>
        <Btn tone="primary" onClick={() => setPhase("run")} className="self-end">
          시동 걸기
        </Btn>
      </div>
    );

  const extra = g.traveled - best.blocks;
  const goal = best.blocks + 3;
  const kmPct = Math.min(100, (g.traveled / goal) * 100);
  const ok = !melted && !g.wasted;

  return (
    <div className="flex flex-col gap-3">
      <Guide goal={`${g.doneIds.length} / ${stops.length}곳 배송`} day={day} />
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div className="rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2">
          <div className="flex justify-between font-bold">
            <span>🚚 달린 거리</span>
            <span className="tabular-nums">{km(g.traveled)}km</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-[#1B2559] bg-[#EEF1F8]">
            <div className={`h-full ${g.traveled > goal ? "bg-[#E0412E]" : "bg-[#3A7BFF]"}`} style={{ width: `${kmPct}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-[#1B2559]/70">{km(goal)}km 안이면 잘한 것</p>
        </div>
        <div className="rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2">
          <div className="flex justify-between font-bold">
            <span>🧊 신선식품</span>
            <span>{freshDone ? "배송 끝" : melted ? "녹음" : `${Math.round(iceLeft * 100)}%`}</span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-[#1B2559] bg-[#EEF1F8]">
            <div className={`h-full ${freshDone ? "bg-[#1E8E55]" : iceLeft < 0.3 ? "bg-[#E0412E]" : "bg-[#5CC8F2]"}`} style={{ width: `${freshDone ? 100 : iceLeft * 100}%` }} />
          </div>
          <p className="mt-0.5 text-xs text-[#1B2559]/70">달릴수록 녹아요</p>
        </div>
      </div>

      <Panel className="p-2 sm:p-3">
        <svg viewBox="-0.7 -0.9 9.4 7.8" className="w-full touch-manipulation" role="img" aria-label="배송 구역 지도">
          <rect x="-0.7" y="-0.9" width="9.4" height="7.8" fill="#C9D2E6" rx="0.3" />
          {Array.from({ length: 8 * 6 }, (_, k) => {
            const x = k % 8;
            const y = Math.floor(k / 8);
            return <rect key={k} x={x + 0.13} y={y + 0.13} width={0.74} height={0.74} rx={0.1} fill={(x + y) % 3 === 0 ? "#BFE5C2" : "#F4F6FB"} />;
          })}
          {g.target && <polyline points={[g.pos, ...g.path].map((p) => `${p.x},${p.y}`).join(" ")} fill="none" stroke="#3A7BFF" strokeWidth={0.1} strokeDasharray="0.2 0.15" strokeLinejoin="round" />}
          <g>
            <circle cx={depot.x} cy={depot.y} r={0.42} fill="#1B2559" />
            <text x={depot.x} y={depot.y + 0.15} fontSize={0.42} textAnchor="middle">🏢</text>
          </g>
          {stops.map((s) => {
            const n = g.doneIds.indexOf(s.id);
            const isDone = n > -1;
            const canTap = phase === "run" && !moving && !isDone;
            const hop = blocks(g.at, s);
            const isLate = s.kind === "late";
            return (
              <g key={s.id} onClick={() => go(s)} className={canTap ? "cursor-pointer" : ""} role="button" aria-label={`${s.name}${isDone ? ", 배송 끝" : `, ${km(hop)}km`}`}>
                <circle cx={s.x} cy={s.y} r={0.6} fill="transparent" />
                <circle cx={s.x} cy={s.y} r={0.42} fill={isDone ? "#3A7BFF" : "#fff"} stroke={s.kind === "fresh" && !isDone ? (melted ? "#E0412E" : "#5CC8F2") : "#1B2559"} strokeWidth={s.kind === "fresh" && !isDone ? 0.12 : 0.07} opacity={isDone ? 0.75 : 1} />
                <text x={s.x} y={s.y + 0.15} fontSize={0.42} textAnchor="middle">{s.emoji}</text>
                {isDone ? (
                  <>
                    <circle cx={s.x + 0.36} cy={s.y - 0.36} r={0.22} fill="#1B2559" />
                    <text x={s.x + 0.36} y={s.y - 0.28} fontSize={0.26} fill="#fff" textAnchor="middle" fontWeight="bold">{n + 1}</text>
                  </>
                ) : (
                  <>
                    <rect x={s.x - 0.45} y={s.y + 0.48} width={0.9} height={0.3} rx={0.15} fill="#1B2559" />
                    <text x={s.x} y={s.y + 0.7} fontSize={0.22} fill="#fff" textAnchor="middle" fontWeight="bold">
                      {km(hop)}km
                    </text>
                    {isLate && (
                      <>
                        <rect x={s.x - 0.42} y={s.y - 0.82} width={0.84} height={0.3} rx={0.15} fill="#FFC93C" stroke="#1B2559" strokeWidth={0.04} />
                        <text x={s.x} y={s.y - 0.6} fontSize={0.21} textAnchor="middle" fontWeight="bold">2시 이후</text>
                      </>
                    )}
                  </>
                )}
              </g>
            );
          })}
          <Truck x={g.pos.x} y={g.pos.y} flip={g.flip} />
          {g.bubble && (
            <g>
              <rect x={g.bubble.x - 1.2} y={g.bubble.y - 1.35} width={2.4} height={0.44} rx={0.22} fill="#fff" stroke="#E0412E" strokeWidth={0.05} />
              <text x={g.bubble.x} y={g.bubble.y - 1.05} fontSize={0.26} textAnchor="middle" fontWeight="bold" fill="#E0412E">
                {g.bubble.text}
              </text>
            </g>
          )}
        </svg>
        <p className="mt-1 px-1 text-xs text-[#1B2559]/70">{phase === "end" ? `가장 짧은 길 ${km(best.blocks)}km` : moving ? "달리는 중" : "집을 누르면 트럭이 가요 · 집 아래 숫자는 여기서 거리"}</p>
      </Panel>

      {phase === "end" && (
        <>
          <Result tone={ok && extra <= 3 ? "good" : ok || extra <= 3 ? "info" : "bad"} title={extra <= 0 ? "가장 짧은 길로 돌았어요" : `가장 짧은 길보다 ${km(extra)}km 길어요`} emoji="🗺️">
            내 길 {km(g.traveled)}km · 가장 짧은 길 {km(best.blocks)}km
          </Result>
          {(melted || g.wasted > 0) && <Callout tone="bad">{melted ? "신선식품은 처음 한두 집 안에 가야 해요. " : ""}{g.wasted > 0 ? "2시 이후 집은 맨 마지막에 가요." : ""}</Callout>}
          <Callout title="실제로는">기사는 아침마다 100곳 넘는 순서를 머릿속으로 짜요.</Callout>
          <Btn tone="primary" onClick={done} className="self-end">
            배송 출발
          </Btn>
        </>
      )}
    </div>
  );
}

function Truck({ x, y, flip }: { x: number; y: number; flip: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) ${flip ? "scale(-1 1)" : ""}`} style={{ pointerEvents: "none" }}>
      <rect x={-0.5} y={-0.36} width={0.62} height={0.5} rx={0.06} fill="#F4F6FB" stroke="#1B2559" strokeWidth={0.06} />
      <path d="M0.12 -0.2 H0.4 L0.52 0 V0.14 H0.12 Z" fill="#3A7BFF" stroke="#1B2559" strokeWidth={0.06} strokeLinejoin="round" />
      <rect x={0.18} y={-0.14} width={0.18} height={0.14} fill="#DDF3FF" />
      <circle cx={-0.3} cy={0.2} r={0.11} fill="#1B2559" />
      <circle cx={0.3} cy={0.2} r={0.11} fill="#1B2559" />
    </g>
  );
}
