import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn } from "../ui";
import { Guide, todayOf } from "./Parts";

const WIDTH = 420;
const HEIGHT = 320;
const WALK_MS = 900;
const RESULT_MS = 1300;
const SHELTER = 8;

const places = [
  { name: "북쪽 마을", emoji: "🏘️", x: 73, y: 51 },
  { name: "정류장", emoji: "🚏", x: 205, y: 55 },
  { name: "보건소", emoji: "🏥", x: 346, y: 65 },
  { name: "시장", emoji: "🛒", x: 67, y: 148 },
  { name: "마을회관", emoji: "🏠", x: 204, y: 153 },
  { name: "큰길 입구", emoji: "🚦", x: 353, y: 168 },
  { name: "남쪽 마을", emoji: "🏘️", x: 77, y: 249 },
  { name: "공원", emoji: "🌳", x: 213, y: 251 },
  { name: "대피소", emoji: "🏫", x: 347, y: 265 },
];

const roads = [
  { from: 0, to: 1 }, { from: 1, to: 2 },
  { from: 0, to: 3 }, { from: 1, to: 4 }, { from: 2, to: 5 },
  { from: 3, to: 4 }, { from: 4, to: 5 },
  { from: 3, to: 6 }, { from: 4, to: 7 }, { from: 5, to: 8 },
  { from: 6, to: 7 }, { from: 7, to: 8 },
  { from: 3, to: 7 }, { from: 1, to: 5 },
];

const maps = [
  { starts: [0, 2, 6], blocked: [0, 4, 8, 10] },
  { starts: [0, 3, 5], blocked: [2, 5, 9, 12] },
  { starts: [1, 2, 6], blocked: [1, 6, 7, 11] },
];

function position(place: number) {
  const { x, y } = places[place];
  return { left: `${x * 100 / WIDTH}%`, top: `${y * 100 / HEIGHT}%` };
}

function pathToShelter(start: number, connected: number[]) {
  const paths = [[start]];
  const visited = new Set([start]);
  for (const path of paths) {
    const current = path[path.length - 1];
    if (current === SHELTER) return path;
    for (const i of connected) {
      const { from, to } = roads[i];
      const next = from === current ? to : to === current ? from : undefined;
      if (next === undefined || visited.has(next)) continue;
      visited.add(next);
      paths.push([...path, next]);
    }
  }
  return [];
}

function TravelingTeam({ path, team }: { path: number[]; team: number }) {
  const marker = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const animation = marker.current?.animate(path.map(position), { duration: WALK_MS, fill: "forwards" });
    return () => animation?.cancel();
  }, [path]);

  return (
    <span aria-hidden="true" ref={marker} style={position(path[0])}
      className="pointer-events-none absolute z-10 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 border-white bg-[#1B2559] text-xs font-bold text-white">
      {team}
    </span>
  );
}

export default function Relief({ change, note, done, mem }: StageProps) {
  const [{ blocked, starts }] = useState(() => pick(maps));
  const day = todayOf(mem);
  const [selected, setSelected] = useState<number | null>(null);
  const [connected, setConnected] = useState<number[]>([]);
  const [paths, setPaths] = useState<number[][] | null>(null);
  const [arrived, setArrived] = useState<number | null>(null);
  const finishTimer = useRef<number | undefined>(undefined);
  const phase = arrived !== null ? "end" : paths ? "run" : "plan";

  useEffect(() => () => window.clearTimeout(finishTimer.current), []);

  const nearbyRoad = (place: number) => roads.findIndex(({ from, to }, i) =>
    !blocked.includes(i) && ((from === selected && to === place) || (to === selected && from === place)),
  );

  const choose = (place: number) => {
    const road = nearbyRoad(place);
    if (road < 0) {
      setSelected(selected === place ? null : place);
      return;
    }
    setConnected((previous) => previous.includes(road) ? previous.filter((i) => i !== road) : [...previous, road]);
    setSelected(null);
  };

  const confirm = () => {
    if (finishTimer.current !== undefined) return;
    const routes = starts.map((place) => pathToShelter(place, connected));
    const count = routes.filter((path) => path.length > 0).length;
    setSelected(null);
    setPaths(routes);

    const finish = () => {
      setArrived(count);
      change({ perf: [-8, -2, -1, 14][count], hp: -5 - day.hp, stress: count === starts.length ? 3 : 8 });
      if (count === starts.length) note("good", "주민 세 팀을 대피소로 안내했어요.");
      else note("bad", `주민 ${starts.length - count}팀이 대피하지 못했어요.`);
      finishTimer.current = window.setTimeout(done, RESULT_MS);
    };

    if (count === 0) finish();
    else finishTimer.current = window.setTimeout(finish, WALK_MS + 50);
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="주민 세 팀을 대피소로 안내해요." />
      <p className="text-sm font-semibold" aria-live="polite">
        {phase === "plan"
          ? "길 양쪽 지역을 차례로 눌러 잇거나 끊어요."
          : phase === "run"
            ? "주민이 대피로를 따라 이동 중이에요."
            : `주민 ${arrived} / ${starts.length}팀이 도착했어요`}
      </p>
      <div className="mx-auto w-full max-w-[32rem]">
        <div className="flex flex-wrap gap-x-4 gap-y-1 pb-2 text-xs font-semibold sm:text-sm">
          <span><span aria-hidden="true" className="mr-1 inline-block w-4 border-t-[3px] border-[#3A7BFF] align-middle" /> 연결한 길</span>
          <span><span aria-hidden="true" className="mr-1 inline-block w-4 border-t-[3px] border-dashed border-[#4287A9] align-middle" /> 침수된 길</span>
        </div>
        <div
          className="relative overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#E5EED4] shadow-[4px_4px_0_#1B2559]"
          style={{ aspectRatio: `${WIDTH} / ${HEIGHT}` }}
          role="group"
          aria-label="마을 대피 지도"
          data-relief={JSON.stringify({ places, roads, blocked, connected, starts, shelter: SHELTER, selected, arrived: arrived ?? 0, phase })}
        >
          <svg aria-hidden="true" viewBox={`0 0 ${WIDTH} ${HEIGHT}`} preserveAspectRatio="none" className="pointer-events-none absolute inset-0 size-full">
            <path d="M0 75Q55 95 97 86T172 94Q213 100 239 77T326 17L325 0H0Z" fill="#DDE9C8" />
            <path d="M0 184Q98 155 165 204T275 218Q352 188 420 208V320H0Z" fill="#D8E8C6" />
            <path d="M0 267Q64 288 99 280T191 289T287 293T420 285V320H0Z" fill="#A4D5E7" />
            <path d="M0 278Q64 299 99 291T191 300T287 304T420 296" fill="none" stroke="#D4EEF7" strokeWidth="3" />
            {roads.map(({ from, to }, i) => {
              const a = places[from];
              const b = places[to];
              const closed = blocked.includes(i);
              const linked = connected.includes(i);
              const x = (a.x + b.x) / 2;
              const y = (a.y + b.y) / 2;
              return (
                <g key={i} data-relief-road={i} data-connected={linked}>
                  <line x1={a.x} x2={b.x} y1={a.y} y2={b.y} stroke="#B2C6A4" strokeWidth="12" />
                  <line
                    x1={a.x} x2={b.x} y1={a.y} y2={b.y}
                    stroke={closed ? "#4287A9" : linked ? "#3A7BFF" : "#FFFCF4"}
                    strokeWidth={closed ? 6 : 8}
                    strokeDasharray={closed ? "7 6" : undefined}
                  />
                  {closed && (
                    <g>
                      <circle cx={x} cy={y} r="10" fill="#E5F5FA" stroke="#4287A9" strokeWidth="2" />
                      <path d={`M${x - 3} ${y - 3}l6 6m0-6-6 6`} stroke="#26546D" strokeWidth="2" strokeLinecap="round" />
                    </g>
                  )}
                </g>
              );
            })}
          </svg>
          {places.map(({ name, emoji }, i) => {
            const team = starts.indexOf(i);
            const showTeam = team >= 0 && !paths?.[team].length;
            const showArrival = i === SHELTER && arrived !== null;
            const badge = showArrival ? `${arrived}팀` : showTeam ? team + 1 : null;
            const residents = showArrival ? `, ${arrived}팀 도착` : showTeam ? `, 주민 ${team + 1}팀` : "";
            const road = nearbyRoad(i);
            const available = road >= 0;
            const chosen = selected === i;
            const highlight = chosen || available ? "border-[#3A7BFF] bg-[#E9F2FF]" : i === SHELTER ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#1B2559] bg-white";
            const connection = available ? (connected.includes(road) ? ", 길 해제 가능" : ", 길 연결 가능") : "";
            return (
              <button
                key={name}
                type="button"
                disabled={phase !== "plan"}
                aria-label={`${name}${residents}${connection}`}
                aria-pressed={chosen}
                data-relief-cell={i}
                data-relief-available={available || undefined}
                className={`absolute flex min-h-11 min-w-11 -translate-x-1/2 -translate-y-1/2 touch-manipulation select-none flex-col items-center justify-center gap-0.5 whitespace-nowrap rounded-xl border-2 px-1.5 py-0.5 shadow-[2px_2px_0_#1B2559] focus-visible:z-10 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559] sm:min-w-16 sm:gap-1 sm:px-2 sm:py-1 ${highlight} ${chosen ? "ring-2 ring-[#3A7BFF]" : available ? "border-dashed" : ""}`}
                style={position(i)}
                onClick={() => choose(i)}
              >
                {badge !== null && (
                  <span aria-hidden="true" className={`absolute -top-2 -right-2 grid h-5 min-w-5 place-items-center rounded-full border border-white px-0.5 text-[11px] leading-none font-bold text-white ${showArrival ? "bg-[#1E8E55]" : "bg-[#1B2559]"}`}>
                    {badge}
                  </span>
                )}
                <span aria-hidden="true" className="text-lg leading-none sm:text-2xl">{emoji}</span>
                <span className="text-[0.625rem] leading-none font-bold sm:text-xs">{name}</span>
              </button>
            );
          })}
          {phase === "run" && paths?.map((path, i) => path.length > 0 && <TravelingTeam key={i} path={path} team={i + 1} />)}
        </div>
      </div>
      {phase === "plan" && <Btn tone="primary" className="self-end" onClick={confirm}>대피로 확정</Btn>}
    </div>
  );
}
