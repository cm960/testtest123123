import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type PointerEvent as RPointerEvent,
} from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { dayOf, depot, km, type Spot } from "./data";
import { Guide } from "./Guide";
import {
  COLS,
  DIRS,
  ROWS,
  bestRoute,
  dirKey,
  dist,
  edgeKey,
  roadsOf,
  tryMove,
  type P,
  type Roads,
} from "./roads";

type Dir = keyof typeof DIRS;
const STEP_MS = 190;
const AUTO_MS = 130;
const ICE_EXTRA = 6; // 신선식품: 곧장 가는 시간 + 이만큼(분) 안에
const ROT: Record<Dir, number> = { right: 0, down: 90, left: 180, up: 270 };

/** 화살표나 끌기로 트럭을 직접 몰아 모든 집을 들른다. 걸린 시간이 기록. */
export default function Route({ change, note, done, mem }: StageProps) {
  const day = useMemo(() => dayOf(mem), [mem]);
  const stops = day.stops;
  const roads = useMemo(() => roadsOf(mem, stops), [mem, stops]);
  const fresh = stops.find((s) => s.kind === "fresh")!;
  const late = stops.find((s) => s.kind === "late")!;
  const iceBudget = useMemo(
    () => dist(roads, depot)[fresh.y][fresh.x] + ICE_EXTRA,
    [roads, fresh],
  );
  const bestPlan = useMemo(() => bestRoute(roads, stops, iceBudget), [roads, stops, iceBudget]);
  const best = bestPlan.min;
  const [phase, setPhase] = useState<"run" | "end">("run");
  const [, draw] = useState(0);
  const g = useRef({
    pos: { ...depot } as P,
    dir: "right" as Dir,
    min: 0,
    blocks: 0,
    doneIds: [] as string[],
    trail: [{ ...depot }] as P[],
    melted: false,
    ended: false,
    moved: false,
    lastStep: 0,
    shake: 0,
    bubble: null as { p: P; text: string; bad: boolean } | null,
  }).current;
  const timers = useRef<{ auto?: number; bubble?: number }>({});
  const atOf = (p: P) => stops.find((s) => s.x === p.x && s.y === p.y);
  const freshDone = g.doneIds.includes(fresh.id);
  const iceLeft = Math.max(0, 1 - g.min / iceBudget);
  const melted = g.melted;
  const left = stops.length - g.doneIds.length;

  const say = (text: string, bad: boolean) => {
    g.bubble = { p: { ...g.pos }, text, bad };
    window.clearTimeout(timers.current.bubble);
    timers.current.bubble = window.setTimeout(() => {
      g.bubble = null;
      draw((n) => n + 1);
    }, 1400);
  };

  const step = (d: Dir, auto = false): boolean => {
    if (g.ended) return false;
    const now = performance.now();
    if (!auto && (timers.current.auto || now - g.lastStep < STEP_MS)) return false;
    g.lastStep = now;
    g.moved = true;
    g.dir = d;
    const to = { x: g.pos.x + DIRS[d].x, y: g.pos.y + DIRS[d].y };
    const m = tryMove(roads, g.pos, to);
    if (!m.ok) {
      g.shake++;
      say(m.why, true);
      draw((n) => n + 1);
      return false;
    }
    g.pos = to;
    g.min += m.min;
    g.blocks++;
    g.trail.push(to);
    if (!g.doneIds.includes(fresh.id) && g.min >= iceBudget) g.melted = true;
    const s = atOf(to);
    let stopHere = false;
    if (s && !g.doneIds.includes(s.id)) {
      if (s.kind === "late" && stops.length - g.doneIds.length > 1)
        say("아직 아무도 없어요", true);
      else {
        g.doneIds.push(s.id);
        say("띵동", false);
        if (g.doneIds.length === stops.length) finish();
        stopHere = true;
      }
    }
    draw((n) => n + 1);
    return !stopHere;
  };

  const finish = () => {
    g.ended = true;
    setPhase("end");
    mem.route = [...g.doneIds];
    mem.routeKm = g.blocks * 0.5;
    mem.freshMelted = g.melted;
    const extra = g.min - best;
    const routePerf = extra <= 0 ? 8 : extra <= 8 ? 4 : -Math.min(8, Math.round(extra / 2));
    change({ hp: -2, perf: routePerf - (g.melted ? 6 : 0), stress: extra > 8 ? 3 : 0 });
    if (g.melted) note("bad", "신선식품이 가는 길에 녹았어요.");
    if (extra <= 0) {
      if (!g.melted) note("good", "가장 빠른 길로 돌았어요.");
    } else if (extra <= 8) {
      if (!g.melted) note("good", "꽤 빠른 길로 돌았어요.");
    } else {
      note("bad", `가장 빠른 길보다 ${extra}분 더 걸렸어요.`);
    }
  };

  // 집을 누르면 가장 빠른 길로 알아서 간다
  const goTo = (s: Spot) => {
    if (g.ended || timers.current.auto || g.doneIds.includes(s.id)) return;
    if (s.kind === "late" && stops.length - g.doneIds.length > 1) {
      g.bubble = { p: { x: s.x, y: s.y }, text: "마지막에 가요", bad: true };
      window.clearTimeout(timers.current.bubble);
      timers.current.bubble = window.setTimeout(() => {
        g.bubble = null;
        draw((n) => n + 1);
      }, 1400);
      draw((n) => n + 1);
      return;
    }
    const dirs = pathTo(roads, g.pos, s);
    if (!dirs.length) return;
    let i = 0;
    const stop = () => {
      window.clearInterval(timers.current.auto);
      timers.current.auto = undefined;
    };
    step(dirs[i++], true);
    if (i >= dirs.length) return;
    timers.current.auto = window.setInterval(() => {
      step(dirs[i++], true);
      if (i >= dirs.length || g.ended) stop();
    }, AUTO_MS);
  };

  // 지도를 끌면 그 방향으로 간다
  const drag = useRef<P | null>(null);
  const mapDown = (e: RPointerEvent<SVGSVGElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const mapMove = (e: RPointerEvent<SVGSVGElement>) => {
    if (!drag.current) return;
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 28) return;
    const d: Dir =
      Math.abs(dx) > Math.abs(dy)
        ? dx > 0
          ? "right"
          : "left"
        : dy > 0
          ? "down"
          : "up";
    drag.current = { x: e.clientX, y: e.clientY };
    step(d);
  };
  const mapUp = () => {
    drag.current = null;
  };

  useEffect(() => {
    if (phase !== "run") return;
    const onKey = (e: KeyboardEvent) => {
      const map: Record<string, Dir> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
      };
      const d = map[e.key];
      if (!d) return;
      e.preventDefault();
      step(d);
    };
    window.addEventListener("keydown", onKey);
    const t = timers.current;
    return () => {
      window.removeEventListener("keydown", onKey);
      window.clearInterval(t.auto);
      window.clearTimeout(t.bubble);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase]);

  const extra = g.min - best;
  const goal = best + 8;
  const ok = !melted;

  return (
    <div className="flex flex-col gap-3">
      <Guide goal={left ? `남은 집 ${left}곳` : "모두 배송"} day={day} />

      <div className="flex flex-col gap-3 sm:grid sm:grid-cols-[minmax(0,480px)_1fr] sm:grid-rows-[auto_auto_1fr] sm:items-start">
        <div className="grid grid-cols-2 gap-2 text-sm sm:col-start-2 sm:row-start-1 sm:grid-cols-1">
          <Hud
            label="⏱ 시간"
            value={`${g.min} / 목표 ${goal}분`}
            pct={Math.min(100, (g.min / goal) * 100)}
            color={g.min > goal ? "bg-[#E0412E]" : "bg-[#3A7BFF]"}
          />
          <Hud
            label="🧊 신선식품"
            value={
              melted
                ? freshDone
                  ? "녹은 채 배송"
                  : "녹음"
                : freshDone
                  ? "배송 끝"
                  : `${Math.round(iceLeft * 100)}%`
            }
            pct={freshDone || melted ? 100 : iceLeft * 100}
            color={
              melted
                ? "bg-[#E0412E]"
                : freshDone
                  ? "bg-[#1E8E55]"
                  : iceLeft < 0.3
                    ? "bg-[#E0412E]"
                    : "bg-[#5CC8F2]"
            }
          />
        </div>

        <Panel className="p-2 sm:col-start-1 sm:row-span-3 sm:row-start-1 sm:p-3">
          <svg
            viewBox={`-0.8 -0.9 ${COLS + 0.6} ${ROWS + 0.7}`}
            className="w-full touch-none select-none"
            role="img"
            aria-label="배송 구역 지도"
            data-map={JSON.stringify({
              roads,
              stops: stops.map((s) => ({
                id: s.id,
                kind: s.kind,
                x: s.x,
                y: s.y,
              })),
              best,
              iceBudget,
              bestPath: bestPlan.path,
            })}
            onPointerDown={mapDown}
            onPointerMove={mapMove}
            onPointerUp={mapUp}
            onPointerCancel={mapUp}
          >
            <rect
              x={-0.8}
              y={-0.9}
              width={COLS + 0.6}
              height={ROWS + 0.7}
              fill="#D8E6C6"
              rx={0.3}
            />
            <Streets roads={roads} />
            {phase === "end" && (
              <polyline
                points={bestPlan.path.map((q) => `${q.x},${q.y}`).join(" ")}
                fill="none"
                stroke="#1E8E55"
                strokeWidth={0.1}
                strokeDasharray="0.22 0.16"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            )}
            <polyline
              points={g.trail.map((q) => `${q.x},${q.y}`).join(" ")}
              fill="none"
              stroke="#3A7BFF"
              strokeWidth={0.14}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.75}
            />
            {stops.map((s) => (
              <House
                key={s.id}
                s={s}
                n={g.doneIds.indexOf(s.id)}
                locked={s === late && left > 1}
                onGo={phase === "run" ? () => goTo(s) : undefined}
                melting={
                  s === fresh && !freshDone
                    ? melted
                      ? "bad"
                      : "ice"
                    : undefined
                }
              />
            ))}
            <g>
              <rect
                x={depot.x - 0.42}
                y={depot.y - 0.42}
                width={0.84}
                height={0.84}
                rx={0.12}
                fill="#1B2559"
              />
              <text
                x={depot.x}
                y={depot.y + 0.14}
                fontSize={0.4}
                textAnchor="middle"
              >
                🏢
              </text>
            </g>
            <Truck p={g.pos} dir={g.dir} shake={g.shake} />
            {g.bubble && (
              <g style={{ pointerEvents: "none" }}>
                <rect
                  x={Math.min(Math.max(g.bubble.p.x, 0.2), COLS - 1.2) - 0.95}
                  y={bubbleY(g.bubble.p) - 0.32}
                  width={1.9}
                  height={0.46}
                  rx={0.23}
                  fill="#fff"
                  stroke={g.bubble.bad ? "#E0412E" : "#1E8E55"}
                  strokeWidth={0.06}
                />
                <text
                  x={Math.min(Math.max(g.bubble.p.x, 0.2), COLS - 1.2)}
                  y={bubbleY(g.bubble.p)}
                  fontSize={0.28}
                  textAnchor="middle"
                  fontWeight="bold"
                  fill={g.bubble.bad ? "#E0412E" : "#1E8E55"}
                >
                  {g.bubble.text}
                </text>
              </g>
            )}
          </svg>
          <div className="mt-1 flex flex-wrap gap-x-2.5 gap-y-0.5 px-1 text-[11px] text-[#1B2559]/70 sm:text-xs">
            <span>🚧 공사 중</span>
            <span>▶ 일방통행</span>
            <span>
              <i className="mr-1 inline-block h-2.5 w-4 rounded-sm bg-[#FFD84D] align-middle" />{" "}
              어린이보호구역 느림
            </span>
            <span>🔒 마지막에</span>
            {phase === "end" && (
              <span className="font-bold text-[#1E8E55]">
                초록 점선 = 신선식품을 지키는 가장 빠른 길
              </span>
            )}
          </div>
        </Panel>

        {phase === "run" ? (
          <div className="flex flex-col items-center gap-1 sm:col-start-2 sm:row-start-2 sm:pt-2">
            {!g.moved && <p className="text-sm font-semibold">갈 집을 눌러요</p>}
          </div>
        ) : (
          <div className="flex flex-col gap-3 sm:col-start-2 sm:row-start-2">
            <Result
              tone={
                ok && extra <= 8 ? "good" : ok || extra <= 8 ? "info" : "bad"
              }
              title={melted ? "신선식품이 녹았어요" : extra <= 0 ? "가장 빠른 길로 돌았어요" : `가장 빠른 길보다 ${extra}분 더`}
              emoji="🗺️"
            >
              내 길 {g.min}분 · {km(g.blocks)}km / 가장 빠른 길 {best}분
            </Result>
            {melted && <Callout tone="bad">신선식품은 곧장 먼저 가요.</Callout>}
            <Btn tone="primary" onClick={done} className="self-end">
              배송 출발
            </Btn>
          </div>
        )}
      </div>
    </div>
  );
}

const bubbleY = (p: P) => (p.y < 1 ? p.y + 0.95 : p.y - 0.73);

function Hud({
  label,
  value,
  pct,
  color,
}: {
  label: string;
  value: string;
  pct: number;
  color: string;
}) {
  return (
    <div className="rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-1.5">
      <div className="flex justify-between gap-1 font-bold">
        <span className="shrink-0">{label}</span>
        <span className="tabular-nums">{value}</span>
      </div>
      <div className="mt-1 h-2.5 overflow-hidden rounded-full border border-[#1B2559] bg-[#EEF1F8]">
        <div
          className={`h-full transition-[width] duration-200 ${color}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}

/** 지금 자리에서 그 집까지 가장 빠른 길(방향 목록) */
function pathTo(r: Roads, from: P, to: P): Dir[] {
  const key = (p: P) => p.y * COLS + p.x;
  const cost = new Map<number, number>([[key(from), 0]]);
  const prev = new Map<number, { p: P; d: Dir }>();
  const todo: P[] = [from];
  while (todo.length) {
    const a = todo.shift()!;
    for (const d of Object.keys(DIRS) as Dir[]) {
      const b = { x: a.x + DIRS[d].x, y: a.y + DIRS[d].y };
      const m = tryMove(r, a, b);
      if (!m.ok) continue;
      const c = cost.get(key(a))! + m.min;
      if (c >= (cost.get(key(b)) ?? Infinity)) continue;
      cost.set(key(b), c);
      prev.set(key(b), { p: a, d });
      todo.push(b);
    }
  }
  const out: Dir[] = [];
  for (let cur = to; key(cur) !== key(from); ) {
    const back = prev.get(key(cur));
    if (!back) return [];
    out.push(back.d);
    cur = back.p;
  }
  return out.reverse();
}

function Streets({ roads }: { roads: Roads }) {
  const lines: { a: P; b: P }[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (x + 1 < COLS) lines.push({ a: { x, y }, b: { x: x + 1, y } });
      if (y + 1 < ROWS) lines.push({ a: { x, y }, b: { x, y: y + 1 } });
    }
  return (
    <g>
      {lines.map(({ a, b }) => {
        const k = edgeKey(a, b);
        const school = roads.school.includes(k);
        return (
          <line
            key={k}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke={school ? "#FFD84D" : "#F4F6FB"}
            strokeWidth={0.3}
            strokeLinecap="round"
          />
        );
      })}
      {lines.map(({ a, b }) => {
        const k = edgeKey(a, b);
        const mx = (a.x + b.x) / 2;
        const my = (a.y + b.y) / 2;
        if (roads.closed.includes(k))
          return (
            <g key={k}>
              <line
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke="#C9D2E6"
                strokeWidth={0.3}
                strokeLinecap="round"
                strokeDasharray="0.12 0.12"
              />
              <text x={mx} y={my + 0.12} fontSize={0.34} textAnchor="middle">
                🚧
              </text>
            </g>
          );
        const fwd = roads.oneway.includes(dirKey(a, b));
        const bwd = roads.oneway.includes(dirKey(b, a));
        if (fwd || bwd) {
          const from = fwd ? a : b;
          const to = fwd ? b : a;
          const ang =
            (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI;
          return (
            <g key={k} transform={`translate(${mx} ${my}) rotate(${ang})`}>
              <path d="M-0.2 -0.14 L0.18 0 L-0.2 0.14 Z" fill="#1B2559" />
            </g>
          );
        }
        if (roads.school.includes(k) && (a.x + a.y) % 2 === 0)
          return (
            <text
              key={k}
              x={mx}
              y={my + 0.07}
              fontSize={0.2}
              textAnchor="middle"
              fontWeight="bold"
              fill="#1B2559"
            >
              30
            </text>
          );
        return null;
      })}
    </g>
  );
}

function House({
  s,
  n,
  locked,
  melting,
  onGo,
}: {
  s: Spot;
  n: number;
  locked: boolean;
  melting?: "ice" | "bad";
  onGo?: () => void;
}) {
  const cx = s.x + 0.42;
  const cy = s.y - 0.42;
  const isDone = n > -1;
  return (
    <g
      data-house={s.id}
      style={{ pointerEvents: onGo && !isDone ? "auto" : "none", cursor: "pointer" }}
      opacity={isDone ? 0.8 : 1}
      onPointerDown={(e) => {
        e.stopPropagation();
        onGo?.();
      }}
    >
      <circle cx={cx - 0.15} cy={cy + 0.15} r={0.6} fill="transparent" />
      <line
        x1={s.x}
        y1={s.y}
        x2={cx}
        y2={cy}
        stroke="#1B2559"
        strokeWidth={0.05}
        strokeDasharray="0.06 0.06"
      />
      <circle
        cx={cx}
        cy={cy}
        r={0.36}
        fill={isDone ? "#3A7BFF" : "#fff"}
        stroke={
          melting === "ice"
            ? "#5CC8F2"
            : melting === "bad"
              ? "#E0412E"
              : "#1B2559"
        }
        strokeWidth={melting ? 0.1 : 0.06}
      />
      <text x={cx} y={cy + 0.13} fontSize={0.38} textAnchor="middle">
        {s.emoji}
      </text>
      {isDone && (
        <>
          <circle cx={cx + 0.3} cy={cy - 0.3} r={0.2} fill="#1B2559" />
          <text
            x={cx + 0.3}
            y={cy - 0.22}
            fontSize={0.24}
            fill="#fff"
            textAnchor="middle"
            fontWeight="bold"
          >
            {n + 1}
          </text>
        </>
      )}
      {!isDone && locked && (
        <text x={cx + 0.32} y={cy - 0.2} fontSize={0.3} textAnchor="middle">
          🔒
        </text>
      )}
      {!isDone && melting && (
        <text x={cx - 0.34} y={cy - 0.2} fontSize={0.3} textAnchor="middle">
          🧊
        </text>
      )}
    </g>
  );
}

function Truck({ p, dir, shake }: { p: P; dir: Dir; shake: number }) {
  return (
    <g
      style={{
        transform: `translate(${p.x}px, ${p.y}px)`,
        transition: `transform ${STEP_MS}ms linear`,
        pointerEvents: "none",
      }}
    >
      <g key={shake} transform={`rotate(${ROT[dir]})`}>
        {shake > 0 && (
          <animateTransform
            attributeName="transform"
            type="translate"
            additive="sum"
            values="0 0;-0.09 0;0.09 0;-0.09 0;0 0"
            dur="0.3s"
          />
        )}
        <rect
          x={-0.34}
          y={-0.19}
          width={0.68}
          height={0.38}
          rx={0.07}
          fill="#F4F6FB"
          stroke="#1B2559"
          strokeWidth={0.06}
        />
        <rect
          x={0.1}
          y={-0.19}
          width={0.24}
          height={0.38}
          rx={0.06}
          fill="#3A7BFF"
          stroke="#1B2559"
          strokeWidth={0.06}
        />
        <rect x={0.28} y={-0.12} width={0.06} height={0.24} fill="#DDF3FF" />
      </g>
    </g>
  );
}
