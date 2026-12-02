export type StopKind = "normal" | "absent" | "rice" | "rain" | "fresh" | "late";

export type Spot = { id: string; name: string; emoji: string; x: number; y: number; kind: StopKind; tag?: string };

/** 대리점(출발지). 지도 칸 좌표 */
export const depot = { x: 0, y: 6 };

export const stops: Spot[] = [
  { id: "bread", name: "햇살동 3번지 빵집", emoji: "🥐", x: 2, y: 4, kind: "normal" },
  { id: "fresh", name: "햇살동 8번지 초록 주택", emoji: "🏠", x: 6, y: 5, kind: "fresh", tag: "🥬 신선식품 · 오전 10시 전에" },
  { id: "apt", name: "햇살동 15번지 햇살아파트", emoji: "🏘️", x: 4, y: 1, kind: "absent" },
  { id: "rice", name: "은행동 2번지 꼭대기 빌라", emoji: "🏚️", x: 7, y: 2, kind: "rice", tag: "🏋️ 쌀 20kg · 5층" },
  { id: "rain", name: "은행동 9번지 꽃집", emoji: "💐", x: 1, y: 1, kind: "rain" },
  { id: "late", name: "은행동 21번지 작은 사무실", emoji: "🏦", x: 8, y: 0, kind: "late", tag: "⏰ 오후 2시 이후에 받을 수 있어요" },
];

export const byId = (id: string) => stops.find((s) => s.id === id)!;

export const blocks = (a: { x: number; y: number }, b: { x: number; y: number }) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** 대리점에서 출발해 순서대로 돈 거리(블록 수) */
export function routeBlocks(ids: string[]) {
  let at: { x: number; y: number } = depot;
  let sum = 0;
  for (const id of ids) {
    const s = byId(id);
    sum += blocks(at, s);
    at = s;
  }
  return sum;
}

export const keepsRules = (ids: string[]) => ids.indexOf("fresh") > -1 && ids.indexOf("fresh") < 2 && ids[ids.length - 1] === "late";

function perms<T>(a: T[]): T[][] {
  if (a.length <= 1) return [a];
  return a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map((p) => [x, ...p]));
}

/** 조건을 지키는 가장 짧은 길(6! 가지를 다 따져 봐요) */
export function bestRoute() {
  let best: string[] = [];
  let len = Infinity;
  for (const p of perms(stops.map((s) => s.id))) {
    if (!keepsRules(p)) continue;
    const l = routeBlocks(p);
    if (l < len) {
      len = l;
      best = p;
    }
  }
  return { ids: best, blocks: len };
}

export const defaultRoute = ["bread", "fresh", "rice", "apt", "rain", "late"];

export const km = (b: number) => (b * 0.5).toFixed(1).replace(/\.0$/, "");

export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
