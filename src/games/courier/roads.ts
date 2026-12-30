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

function perms<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}

/** from에서 to까지 가장 빠른 길의 네거리 목록(from 제외) */
export function shortestPath(r: Roads, from: P, to: P): P[] {
  const d = dist(r, from);
  // 도착점에서 거꾸로: 바로 앞 네거리는 거리가 정확히 한 칸 비용만큼 작다
  const path: P[] = [];
  let cur = to;
  let guard = 0;
  while ((cur.x !== from.x || cur.y !== from.y) && guard++ < 200) {
    path.unshift(cur);
    let prev: P | null = null;
    for (const v of Object.values(DIRS)) {
      const a = { x: cur.x - v.x, y: cur.y - v.y };
      if (a.x < 0 || a.x >= COLS || a.y < 0 || a.y >= ROWS) continue;
      const m = tryMove(r, a, cur);
      if (m.ok && d[a.y][a.x] + m.min === d[cur.y][cur.x]) {
        prev = a;
        break;
      }
    }
    if (!prev) break;
    cur = prev;
  }
  return path;
}

/** 신선식품 먼저, 2시 집 마지막으로 가장 빨리 도는 길 */
export function bestRoute(r: Roads, stops: Spot[]): { min: number; order: Spot[]; path: P[] } {
  const fresh = stops.find((s) => s.kind === "fresh")!;
  const late = stops.find((s) => s.kind === "late")!;
  const mid = stops.filter((s) => s !== fresh && s !== late);
  const table = new Map<Spot | typeof depot, number[][]>();
  for (const s of [depot, fresh, ...mid]) table.set(s, dist(r, s));
  let best = Infinity;
  let bestOrder: Spot[] = [];
  for (const p of perms(mid)) {
    const order = [fresh, ...p, late];
    let at: P = depot;
    let sum = 0;
    for (const s of order) {
      sum += table.get(at)![s.y][s.x];
      at = s;
    }
    if (sum < best) {
      best = sum;
      bestOrder = order;
    }
  }
  const path: P[] = [depot];
  let at: P = depot;
  for (const s of bestOrder) {
    path.push(...shortestPath(r, at, s));
    at = s;
  }
  return { min: best, order: bestOrder, path };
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
