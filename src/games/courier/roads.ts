import { shuffle } from "../types";
import { depot, type Spot } from "./data";

export type P = { x: number; y: number };
export const COLS = 9; // 네거리 x: 0..8
export const ROWS = 7; // 네거리 y: 0..6
export const MIN_BLOCK = 2; // 한 칸 가는 데 걸리는 분
export const MIN_SCHOOL = 4; // 어린이보호구역 한 칸

/** 두 네거리를 잇는 길의 이름. 방향과 상관없이 같다. */
export const edgeKey = (a: P, b: P) => (a.y < b.y || (a.y === b.y && a.x < b.x) ? `${a.x},${a.y}-${b.x},${b.y}` : `${b.x},${b.y}-${a.x},${a.y}`);
/** a→b 방향 길 이름(일방통행용) */
export const dirKey = (a: P, b: P) => `${a.x},${a.y}>${b.x},${b.y}`;

export type Roads = {
  closed: string[]; // 공사 중
  oneway: string[]; // 허용되는 방향(dirKey)
  school: string[]; // 어린이보호구역
};

export const DIRS: Record<"up" | "down" | "left" | "right", P> = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

const inside = (p: P) => p.x >= 0 && p.x < COLS && p.y >= 0 && p.y < ROWS;

function allEdges(): [P, P][] {
  const out: [P, P][] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      if (x + 1 < COLS) out.push([{ x, y }, { x: x + 1, y }]);
      if (y + 1 < ROWS) out.push([{ x, y }, { x, y: y + 1 }]);
    }
  return out;
}

/** a에서 b로 갈 수 있으면 걸리는 분, 아니면 그 이유 */
export function tryMove(r: Roads, a: P, b: P): { ok: true; min: number } | { ok: false; why: string } {
  if (!inside(b)) return { ok: false, why: "길이 없어요" };
  const k = edgeKey(a, b);
  if (r.closed.includes(k)) return { ok: false, why: "공사 중" };
  const back = dirKey(b, a);
  if (r.oneway.includes(back)) return { ok: false, why: "일방통행" };
  return { ok: true, min: r.school.includes(k) ? MIN_SCHOOL : MIN_BLOCK };
}

/** 한 네거리에서 모든 네거리까지 걸리는 분 */
export function dist(r: Roads, from: P): number[][] {
  const d = Array.from({ length: ROWS }, () => Array(COLS).fill(Infinity) as number[]);
  d[from.y][from.x] = 0;
  const todo: P[] = [from];
  while (todo.length) {
    todo.sort((p, q) => d[p.y][p.x] - d[q.y][q.x]);
    const a = todo.shift()!;
    for (const v of Object.values(DIRS)) {
      const b = { x: a.x + v.x, y: a.y + v.y };
      const m = tryMove(r, a, b);
      if (!m.ok) continue;
      const nd = d[a.y][a.x] + m.min;
      if (nd < d[b.y][b.x]) {
        d[b.y][b.x] = nd;
        todo.push(b);
      }
    }
  }
  return d;
}

type RouteStep = { point: P; delivered: number; previous: RouteStep | null };

/** 실제로 지나가는 집에 배송하며 신선식품을 녹이지 않는 최단 경로 */
export function bestRoute(r: Roads, stops: Spot[], iceBudget: number): { min: number; path: P[] } {
  const cell = (p: P) => p.y * COLS + p.x;
  const stopAt = Array<number>(ROWS * COLS).fill(0);
  stops.forEach((s, i) => { stopAt[cell(s)] = 1 << i; });
  const fresh = 1 << stops.findIndex((s) => s.kind === "fresh");
  const late = 1 << stops.findIndex((s) => s.kind === "late");
  const all = (1 << stops.length) - 1;
  const index = (p: P, delivered: number) => delivered * ROWS * COLS + cell(p);
  const times = Array<number>((all + 1) * ROWS * COLS).fill(Infinity);
  times[index(depot, 0)] = 0;
  // 이동 시간이 정수여서 걸린 분별로 모아 빠른 경로부터 탐색한다.
  const pending: RouteStep[][] = [[{ point: depot, delivered: 0, previous: null }]];
  for (let min = 0; min < pending.length; min++) {
    const queue = pending[min];
    if (!queue) continue;
    for (const step of queue) {
      if (times[index(step.point, step.delivered)] !== min) continue;
      if (step.delivered === all) {
        const path: P[] = [];
        for (let cur: RouteStep | null = step; cur; cur = cur.previous) path.push(cur.point);
        return { min, path: path.reverse() };
      }
      for (const v of Object.values(DIRS)) {
        const point = { x: step.point.x + v.x, y: step.point.y + v.y };
        const move = tryMove(r, step.point, point);
        if (!move.ok) continue;
        const nextMin = min + move.min;
        if (!(step.delivered & fresh) && nextMin >= iceBudget) continue;
        const stop = stopAt[cell(point)];
        const delivered = stop === late && (step.delivered | late) !== all
          ? step.delivered
          : step.delivered | stop;
        const next = index(point, delivered);
        if (nextMin >= times[next]) continue;
        times[next] = nextMin;
        (pending[nextMin] ??= []).push({ point, delivered, previous: step });
      }
    }
  }
  return { min: Infinity, path: [depot] };
}

/** 공사·일방통행·어린이보호구역을 무작위로 놓되, 모든 집끼리 오갈 수 있게 */
export function makeRoads(stops: Spot[]): Roads {
  const keyNodes: P[] = [depot, ...stops];
  const isKey = (p: P) => keyNodes.some((k) => k.x === p.x && k.y === p.y);
  for (let guard = 0; guard < 300; guard++) {
    const edges = shuffle(allEdges());
    const r: Roads = { closed: [], oneway: [], school: [] };
    // 어린이보호구역: 가로로 이어진 3칸
    const sy = 1 + Math.floor(Math.random() * (ROWS - 2));
    const sx = Math.floor(Math.random() * (COLS - 3));
    for (let i = 0; i < 3; i++) r.school.push(edgeKey({ x: sx + i, y: sy }, { x: sx + i + 1, y: sy }));
    let closed = 0;
    let oneway = 0;
    for (const [a, b] of edges) {
      const k = edgeKey(a, b);
      if (r.school.includes(k)) continue;
      if (closed < 5 && !isKey(a) && !isKey(b)) {
        r.closed.push(k);
        closed++;
      } else if (oneway < 4) {
        r.oneway.push(Math.random() < 0.5 ? dirKey(a, b) : dirKey(b, a));
        oneway++;
      }
      if (closed >= 5 && oneway >= 4) break;
    }
    const ok = keyNodes.every((from) => {
      const d = dist(r, from);
      return keyNodes.every((to) => d[to.y][to.x] < Infinity);
    });
    if (ok) return r;
  }
  return { closed: [], oneway: [], school: [] };
}

/** 하루 동안 같은 길 사정을 쓰도록 mem에 보관 */
export function roadsOf(mem: Record<string, unknown>, stops: Spot[]): Roads {
  if (!mem.roads) mem.roads = makeRoads(stops);
  return mem.roads as Roads;
}
