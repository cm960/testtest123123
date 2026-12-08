import { pick, shuffle } from "../types";

export type StopKind = "normal" | "absent" | "fresh" | "late" | "heavy" | "rain" | "guard" | "heat" | "icy" | "wrong" | "return" | "dog";

export type Spot = { id: string; name: string; emoji: string; x: number; y: number; kind: StopKind; tag?: string; floors?: number; item?: string };

export type Weather = "sunny" | "rain" | "heat" | "snow" | "holiday";

export type Day = {
  weather: Weather;
  zone: [string, string];
  others: string[];
  boxCount: number;
  stops: Spot[];
};

type P = { x: number; y: number };

/** 대리점(출발지). 지도 칸 좌표 */
export const depot: P = { x: 0, y: 6 };

export const WEATHER: Record<Weather, { emoji: string; name: string; line: string; stopHp: number; travel: number; special: StopKind; stopCount: number; boxCount: number }> = {
  sunny: { emoji: "☀️", name: "맑음", line: "배송하기 좋은 날. 그래도 상자는 많아요.", stopHp: 0, travel: 0, special: "guard", stopCount: 6, boxCount: 14 },
  rain: { emoji: "☔", name: "비", line: "상자가 젖지 않게 비닐을 꼭 챙겨요.", stopHp: -1, travel: 3, special: "rain", stopCount: 6, boxCount: 14 },
  heat: { emoji: "🥵", name: "폭염 34도", line: "트럭 안은 40도가 넘어요. 물을 자주 마셔요.", stopHp: -3, travel: 0, special: "heat", stopCount: 6, boxCount: 14 },
  snow: { emoji: "❄️", name: "눈·한파", line: "길이 미끄러워요. 계단과 언덕을 조심해요.", stopHp: -2, travel: 6, special: "icy", stopCount: 6, boxCount: 14 },
  holiday: { emoji: "🎁", name: "명절 앞 물량 폭주", line: "평소보다 상자가 훨씬 많아요. 한 집이 더 있어요.", stopHp: -1, travel: 0, special: "wrong", stopCount: 7, boxCount: 20 },
};

const TOWNS = ["햇살동", "은행동", "달빛동", "바람동", "별빛동", "구름동", "노을동", "소나무동"];

const PLACES: Record<StopKind, [string, string][]> = {
  normal: [["편의점", "🏪"], ["치킨집", "🍗"], ["빵집", "🥐"], ["미용실", "💈"], ["원룸", "🏢"]],
  absent: [["아파트 702호", "🏘️"], ["원룸 203호", "🏢"]],
  fresh: [["초록 주택", "🏠"], ["할머니 댁", "🏡"]],
  late: [["작은 사무실", "🏦"], ["피아노 학원", "🏫"]],
  heavy: [["꼭대기 빌라", "🏚️"], ["옥탑방", "🏚️"]],
  rain: [["꽃집", "💐"], ["서점", "📚"]],
  guard: [["큰 아파트 1204호", "🏘️"]],
  heat: [["언덕 위 주택", "🏡"]],
  icy: [["언덕 위 빌라", "🏚️"]],
  wrong: [["파란 대문 집", "🚪"]],
  return: [["옷가게", "👗"]],
  dog: [["마당 있는 집", "🐕"]],
};

const HEAVY = [
  { item: "쌀 20kg", floors: 5 },
  { item: "생수 2L 12병", floors: 4 },
  { item: "김장 배추 한 상자", floors: 3 },
];

const TAGS: Partial<Record<StopKind, string>> = {
  fresh: "🥬 신선식품 · 오전 10시 전에",
  late: "⏰ 오후 2시 이후에 받을 수 있어요",
  return: "↩️ 반품 수거도 있어요",
};

function spotPositions(n: number): P[] {
  const out: P[] = [];
  let guard = 0;
  while (out.length < n && guard++ < 500) {
    const p = { x: Math.floor(Math.random() * 9), y: Math.floor(Math.random() * 7) };
    if (blocks(p, depot) < 2) continue;
    if (out.some((q) => blocks(p, q) < 2)) continue;
    out.push(p);
  }
  return out;
}

export function makeDay(): Day {
  const weather = pick<Weather>(["sunny", "rain", "heat", "snow", "holiday"]);
  const w = WEATHER[weather];
  const towns = shuffle(TOWNS);
  const zone: [string, string] = [towns[0], towns[1]];
  const kinds: StopKind[] = ["fresh", "late", "absent", "heavy", w.special, pick<StopKind>(["normal", "return", "dog", "normal"])];
  if (w.stopCount > 6) kinds.push("normal");
  const pos = spotPositions(kinds.length);
  const usedNums = new Set<number>();
  const heavy = pick(HEAVY);
  const stops = shuffle(kinds).map((kind, i) => {
    const [place, emoji] = pick(PLACES[kind]);
    let num = 1 + Math.floor(Math.random() * 40);
    while (usedNums.has(num)) num = 1 + Math.floor(Math.random() * 40);
    usedNums.add(num);
    const town = zone[i % 2];
    const s: Spot = { id: kind === "normal" ? `normal${i}` : kind, name: `${town} ${num}번지 ${place}`, emoji, x: pos[i].x, y: pos[i].y, kind, tag: TAGS[kind] };
    if (kind === "heavy") {
      s.item = heavy.item;
      s.floors = heavy.floors;
      s.tag = `🏋️ ${heavy.item} · ${heavy.floors}층 계단`;
    }
    return s;
  });
  return { weather, zone, others: towns.slice(2), boxCount: w.boxCount, stops };
}

/** 하루 동안 같은 날씨·배송지를 쓰도록 mem에 보관 */
export function dayOf(mem: Record<string, unknown>): Day {
  if (!mem.day) mem.day = makeDay();
  return mem.day as Day;
}

export const blocks = (a: P, b: P) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** 대리점에서 출발해 순서대로 돈 거리(블록 수) */
export function routeBlocks(stops: Spot[], ids: string[]) {
  let at: P = depot;
  let sum = 0;
  for (const id of ids) {
    const s = stops.find((x) => x.id === id)!;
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

/** 조건을 지키는 가장 짧은 길(모든 순서를 다 따져 봐요) */
export function bestRoute(stops: Spot[]) {
  let best: string[] = [];
  let len = Infinity;
  for (const p of perms(stops.map((s) => s.id))) {
    if (!keepsRules(p)) continue;
    const l = routeBlocks(stops, p);
    if (l < len) {
      len = l;
      best = p;
    }
  }
  return { ids: best, blocks: len };
}

export const km = (b: number) => (b * 0.5).toFixed(1).replace(/\.0$/, "");

export const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(Math.round(m % 60)).padStart(2, "0")}`;
