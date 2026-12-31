import { useRef, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const COLS = 6;
const ROWS = 5;
const LIMIT = 45;
const WALK_MS = 850;

const maps = [
  ["1..~.2", ".~....", "...~..", "~...~.", "3....S"],
  [".2..~1", "...~..", "~.....", "..~..~", "3..S.."],
  ["S..~.1", ".~....", "...~..", "..~...", "2...~3"],
];

const directions = [
  { key: "ArrowUp", label: "위", arrow: "↑", x: 0, y: -1 },
  { key: "ArrowLeft", label: "왼쪽", arrow: "←", x: -1, y: 0 },
  { key: "ArrowDown", label: "아래", arrow: "↓", x: 0, y: 1 },
  { key: "ArrowRight", label: "오른쪽", arrow: "→", x: 1, y: 0 },
] as const;
type Direction = (typeof directions)[number];

function village() {
  const cells = pick(maps).join("").split("");
  return { cells, shelter: cells.indexOf("S"), starts: ["1", "2", "3"].map((n) => cells.indexOf(n)) };
}

function nextCell(cell: number, { x, y }: Direction) {
  const col = cell % COLS + x;
  const row = Math.floor(cell / COLS) + y;
  return col < 0 || col >= COLS || row < 0 || row >= ROWS ? -1 : row * COLS + col;
}

export default function Relief({ change, note, done, mem }: StageProps) {
  const [map] = useState(village);
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [selected, setSelected] = useState(map.starts[0]);
  const [signs, setSigns] = useState<Record<number, Direction>>({});
  const [groups, setGroups] = useState(map.starts);
  const [left, setLeft] = useState(LIMIT);
  const timing = useRef({ deadline: 0, nextWalk: 0, finished: false });
  const buttons = useRef<Array<HTMLButtonElement | null>>([]);
  const safe = groups.filter((cell) => cell === map.shelter).length;

  const finish = (arrived: number) => {
    if (timing.current.finished) return;
    timing.current.finished = true;
    setPhase("end");
    change({ perf: [-8, -2, 6, 14][arrived], hp: -5 - day.hp, stress: arrived === 3 ? 3 : 8 });
    if (arrived === 3) note("good", "주민 세 팀을 대피소로 안내했어요.");
    else note("bad", `주민 ${3 - arrived}팀이 대피 시간에 늦었어요.`);
  };

  useTick(phase === "run", 100, () => {
    const now = Date.now();
    const remaining = Math.max(0, (timing.current.deadline - now) / 1000);
    setLeft(remaining);
    if (!remaining) return finish(safe);
    if (now < timing.current.nextWalk) return;
    timing.current.nextWalk = now + WALK_MS;
    const next = groups.map((cell) => signs[cell] ? nextCell(cell, signs[cell]) : cell);
    setGroups(next);
    const arrived = next.filter((cell) => cell === map.shelter).length;
    if (arrived === map.starts.length) finish(arrived);
  });

  const start = () => {
    const now = Date.now();
    timing.current.deadline = now + LIMIT * 1000;
    timing.current.nextWalk = now + WALK_MS;
    setPhase("run");
  };

  const canPlace = (from: number, direction: Direction) => {
    const to = nextCell(from, direction);
    return phase !== "end" && from !== map.shelter && to >= 0 && map.cells[to] !== "~";
  };

  const place = (from: number, direction: Direction, moveFocus = false) => {
    if (!canPlace(from, direction)) return;
    const to = nextCell(from, direction);
    setSigns((previous) => ({ ...previous, [from]: direction }));
    setSelected(to);
    if (moveFocus) buttons.current[to]?.focus();
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="대피로를 연결해 주민 세 팀을 안내해요." />
      {phase === "run" && <TimeBar left={left} total={LIMIT} />}
      {phase !== "end" && (
        <>
          <p className="text-sm font-semibold">길 칸을 고르고 화살표로 다음 칸까지 이어요.</p>
          <div className="mx-auto w-full max-w-[32rem]">
            <div className="flex items-center justify-between gap-2 pb-2 text-sm font-semibold">
              <span><span aria-hidden>🌊</span> 막힌 길</span>
              <span aria-live="polite">대피소 도착 {safe} / {groups.length}팀</span>
            </div>
            <div className="relative grid grid-cols-6 gap-px overflow-hidden rounded-2xl border-2 border-[#1B2559] bg-[#1B2559] shadow-[4px_4px_0_#1B2559]" aria-label="마을 대피 지도" role="group" data-relief={JSON.stringify({ cells: map.cells, groups, shelter: map.shelter, selected })}>
              {map.cells.map((cell, i) => {
                const blocked = cell === "~";
                const shelter = i === map.shelter;
                const team = map.starts.indexOf(i) + 1;
                const sign = signs[i];
                const spot = blocked ? "막힌 길" : shelter ? "대피소" : team ? `${team}팀 출발` : "길";
                return (
                  <button
                    key={i}
                    ref={(element) => { buttons.current[i] = element; }}
                    type="button"
                    disabled={blocked}
                    aria-pressed={i === selected}
                    aria-label={`${Math.floor(i / COLS) + 1}행 ${i % COLS + 1}열 ${spot}${sign ? `, ${sign.label} 방향 표지` : ""}`}
                    data-relief-cell={i}
                    onClick={() => setSelected(i)}
                    onKeyDown={(e) => {
                      const direction = directions.find(({ key }) => key === e.key);
                      if (!direction) return;
                      e.preventDefault();
                      place(i, direction, true);
                    }}
                    className={`relative aspect-square touch-manipulation select-none focus-visible:z-10 focus-visible:outline-3 focus-visible:-outline-offset-4 focus-visible:outline-[#1B2559] ${blocked ? "bg-[#91C4EB]" : shelter ? "bg-[#C0E5AE]" : sign ? "bg-[#DCEBFF]" : "bg-[#FFF6DE]"}`}
                  >
                    {i === selected && <span className="pointer-events-none absolute inset-0 ring-[3px] ring-inset ring-[#3A7BFF]" aria-hidden="true" />}
                    <span aria-hidden="true" className={`font-display leading-none ${sign ? "text-xl text-[#164885] sm:text-3xl" : "text-lg sm:text-2xl"}`}>
                      {blocked ? "🌊" : shelter ? "🏫" : sign?.arrow ?? "·"}
                    </span>
                    {(team > 0 || shelter) && (
                      <span aria-hidden="true" className="absolute inset-x-0 bottom-0 font-semibold leading-4 text-[0.6rem] sm:bottom-0.5 sm:text-xs">
                        {shelter ? "대피소" : `${team}팀`}
                      </span>
                    )}
                  </button>
                );
              })}
              {groups.map((cell, i) => cell !== map.shelter && (
                <span
                  key={i}
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 grid h-4 min-w-4 place-items-center rounded-full bg-[#1B2559] px-0.5 text-[0.6rem] leading-none font-bold text-white transition-[top,left] duration-500 sm:h-5 sm:min-w-5 sm:text-xs"
                  style={{ left: `calc(${(cell % COLS) * 100 / COLS}% + ${2 + i * 7}px)`, top: `calc(${Math.floor(cell / COLS) * 100 / ROWS}% + 3px)` }}
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2" aria-label="대피로 표지 배치" role="group">
              {directions.map((direction) => (
                <Btn key={direction.key} aria-label={`${direction.label} 방향 표지 놓기`} disabled={!canPlace(selected, direction)} className="!px-1 !py-2 text-xl touch-manipulation" onClick={() => place(selected, direction)}>
                  {direction.arrow}
                </Btn>
              ))}
            </div>
          </div>
          {phase === "ready" && <Btn tone="primary" className="self-end" onClick={start}>대피 안내 시작</Btn>}
        </>
      )}
      {phase === "end" && (
        <>
          <Result tone={safe === 3 ? "good" : safe > 0 ? "info" : "bad"} title={`주민 ${safe} / ${groups.length}팀이 도착했어요`} />
          <Btn tone="primary" className="self-end" onClick={done}>오후 근무로</Btn>
        </>
      )}
    </div>
  );
}
