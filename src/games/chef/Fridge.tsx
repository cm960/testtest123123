import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { cancelNativeTouchMove } from "../touch";
import { Guide, TimeBar, todayOf, useFrame } from "./Parts";

type Zone = "top" | "low" | "bin";
type Food = { name: string; sub: string; zone: Zone; color: string; why: string };
const tops: Food[] = [
  { name: "시금치나물", sub: "오늘 무침", zone: "top", color: "#6FA653", why: "바로 먹는 음식은 위 칸" },
  { name: "멸치볶음", sub: "오늘 만듦", zone: "top", color: "#B98A5A", why: "바로 먹는 음식은 위 칸" },
  { name: "씻은 상추", sub: "쌈으로 냄", zone: "top", color: "#8CCB62", why: "바로 먹는 채소는 위 칸" },
  { name: "두부조림", sub: "오늘 만듦", zone: "top", color: "#E5B565", why: "바로 먹는 음식은 위 칸" },
  { name: "썬 오이", sub: "냉국에 넣음", zone: "top", color: "#A5D88A", why: "바로 먹는 채소는 위 칸" },
];
const lows: Food[] = [
  { name: "생닭", sub: "내일 삶음", zone: "low", color: "#F7CDB4", why: "날고기는 맨 아래 칸" },
  { name: "생고등어", sub: "내일 구움", zone: "low", color: "#8FAFC9", why: "날생선은 맨 아래 칸" },
  { name: "생돼지고기", sub: "양념 전", zone: "low", color: "#F09A94", why: "날고기는 맨 아래 칸" },
  { name: "양념 제육", sub: "아직 안 익힘", zone: "low", color: "#D8553F", why: "양념해도 날고기는 아래 칸" },
];
const bins: Food[] = [
  { name: "깍두기", sub: "손님상에 나갔음", zone: "bin", color: "#E4664F", why: "손님상에 나간 음식은 버리기" },
  { name: "계란말이", sub: "손님이 남김", zone: "bin", color: "#FFD65C", why: "손님이 남긴 음식은 버리기" },
  { name: "우유", sub: "기한 어제까지", zone: "bin", color: "#FFFFFF", why: "기한이 지난 재료는 버리기" },
  { name: "콩나물", sub: "미끈하고 쉰내", zone: "bin", color: "#EFE3A6", why: "상한 재료는 버리기" },
];
const LIMIT = 40;
const SHOWN = 6;
const zones: { id: Zone; name: string; sub: string }[] = [
  { id: "top", name: "위 칸", sub: "바로 먹는 음식" },
  { id: "low", name: "맨 아래 칸", sub: "날고기와 생선" },
  { id: "bin", name: "버리기", sub: "못 쓰는 음식" },
];

export default function Fridge({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const foods = useMemo(() => shuffle([...shuffle(tops).slice(0, 4), ...shuffle(lows).slice(0, 3), ...shuffle(bins).slice(0, 3)]), []);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [put, setPut] = useState<Record<string, Zone>>({});
  const [held, setHeld] = useState<string | null>(null);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [, draw] = useState(0);
  const g = useRef({ left: LIMIT, sx: 0, sy: 0, moved: false }).current;
  const stage = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (stage.current) return cancelNativeTouchMove(stage.current, () => g.moved);
  }, [g]);

  const wrong = foods.filter((f) => put[f.name] !== f.zone);
  const finish = () => {
    setPhase("end");
    setDrag(null);
    const n = wrong.length;
    change({ perf: n === 0 ? 12 : n <= 2 ? 5 : n <= 4 ? -3 : -10, hp: -3 - Math.round(day.hp / 2), stress: n <= 2 ? 1 : 5 });
    if (n === 0) note("good", "냉장고를 위생 규칙대로 정리했어요.");
    if (n > 2) note("bad", `음식 ${n}개를 잘못 정리했어요.`);
    note("hard", "손님이 떠난 뒤에도 주방 일이 남았어요.");
  };
  useFrame(phase === "run", (dt) => {
    g.left -= dt;
    if (g.left <= 0) return finish();
    draw((n) => n + 1);
  });

  // 작은 화면에서도 맨 아래 칸까지 끌 수 있게 조리대를 위로 올린다
  const board = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (phase === "run") board.current?.scrollIntoView({ block: "start" });
  }, [phase]);

  const place = (z: Zone) => {
    if (phase !== "run" || !held) return;
    setPut((p) => ({ ...p, [held]: z }));
    setHeld(null);
  };
  const down = (e: PointerEvent<HTMLButtonElement>, name: string) => {
    if (phase !== "run") return;
    e.currentTarget.setPointerCapture(e.pointerId);
    Object.assign(g, { sx: e.clientX, sy: e.clientY, moved: false });
    setHeld(name);
  };
  const move = (e: PointerEvent) => {
    if (!e.buttons || !held || phase !== "run") return;
    const x = e.clientX - g.sx;
    const y = e.clientY - g.sy;
    if (Math.hypot(x, y) > 8) g.moved = true;
    if (g.moved) setDrag({ x, y });
  };
  const up = (e: PointerEvent) => {
    if (!g.moved) return;
    const z = document.elementsFromPoint(e.clientX, e.clientY).map((el) => (el as HTMLElement).dataset.zone).find(Boolean) as Zone | undefined;
    if (z) place(z);
    else setHeld(null);
    setDrag(null);
    g.moved = false;
  };

  const chip = (f: Food) => (
    <button
      key={f.name}
      type="button"
      data-food={f.zone}
      disabled={phase !== "run"}
      aria-pressed={held === f.name}
      onPointerDown={(e) => down(e, f.name)}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={() => {
        g.moved = false;
        setDrag(null);
        setHeld(null);
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.detail === 0) setHeld(f.name);
      }}
      style={held === f.name && drag ? { transform: `translate(${drag.x}px, ${drag.y}px)`, zIndex: 20 } : undefined}
      className={`relative flex touch-none select-none items-center gap-2 rounded-xl border-2 border-[#1B2559] px-2 text-left text-sm ${put[f.name] ? "min-h-9 py-1" : "py-1.5"} focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${held === f.name ? "bg-[#FFE8CF] outline-3 outline-[#3A7BFF]" : "bg-white"} ${phase === "end" && put[f.name] !== f.zone ? "!border-[#E0412E] !bg-[#FFE9E5]" : ""}`}
    >
      <svg viewBox="0 0 30 24" className={`w-8 shrink-0 ${put[f.name] ? "hidden sm:block" : ""}`} aria-hidden stroke="#1B2559" strokeWidth={1.6} strokeLinejoin="round">
        <path d="M3 9 H27 L25 21 Q24.6 22.6 23 22.6 H7 Q5.4 22.6 5 21Z" fill={f.color} />
        <rect x={1.4} y={4.6} width={27.2} height={4.6} rx={1.6} fill="#E8F1FA" />
      </svg>
      <span className="leading-tight">
        <b className="block">{f.name}</b>
        <span className={`text-xs ${put[f.name] ? "hidden sm:inline" : ""}`}>{f.sub}</span>
      </span>
    </button>
  );

  const left = foods.filter((f) => !put[f.name]);
  return (
    <div ref={stage} className="flex flex-col gap-4">
      <Guide mem={mem} goal="음식을 알맞은 칸에 넣고, 못 쓰는 건 버려요." />
      {phase === "ready" ? (
        <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>냉장고 열기</Btn>
      ) : (
        <>
          {phase === "run" && <div ref={board} className="scroll-mt-28"><TimeBar left={g.left} total={LIMIT} /></div>}
          {phase === "run" && (
            <div className="grid min-h-28 grid-cols-2 content-start gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#E9C48F] p-3 sm:grid-cols-4">
              {left.slice(0, SHOWN).map(chip)}
              {left.length > SHOWN && <p className="col-span-full text-center text-sm">뒤에 {left.length - SHOWN}개 더 있어요</p>}
              {!left.length && <p className="col-span-full py-6 text-center font-semibold">조리대가 비었어요</p>}
            </div>
          )}
          <div className="grid grid-cols-[1fr_7.5rem] gap-3 sm:grid-cols-[1fr_12rem]">
            {zones.map((z) => (
              <div
                key={z.id}
                data-zone={z.id}
                onClick={() => !g.moved && place(z.id)}
                className={`min-h-24 rounded-2xl sm:min-h-28 border-2 border-[#1B2559] p-2.5 ${z.id === "bin" ? "col-start-2 row-span-2 row-start-1 bg-[#D9DEE8]" : "col-start-1 bg-[#E4F3FF]"} ${held ? "cursor-pointer border-dashed" : ""}`}
              >
                <button
                  type="button"
                  data-put={z.id}
                  disabled={!held}
                  onClick={(e) => {
                    e.stopPropagation();
                    place(z.id);
                  }}
                  className="mb-2 block w-full rounded-lg text-left focus-visible:outline-3 focus-visible:outline-[#3A7BFF]"
                >
                  <b>{z.name}</b>
                  <span className="block text-xs">{z.sub}</span>
                </button>
                <div className="flex flex-wrap gap-1.5">{foods.filter((f) => put[f.name] === z.id).map(chip)}</div>
              </div>
            ))}
          </div>
        </>
      )}
      {phase === "run" && <Btn tone="primary" className="self-end" disabled={!!left.length} onClick={finish}>냉장고 닫기</Btn>}
      {phase === "end" && (
        <>
          <Result tone={!wrong.length ? "good" : wrong.length <= 2 ? "info" : "bad"} title={`${foods.length}개 중 ${foods.length - wrong.length}개를 맞게 정리했어요`}>
            {[...new Set(wrong.map((f) => f.why))].slice(0, 2).join(", ") || "내일 쓸 재료가 안전해요"}
          </Result>
          <Callout title="실제로는 이래요">날고기에서 나온 물이 다른 음식에 떨어지지 않게 맨 아래에 둬요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>앞치마 벗기</Btn>
        </>
      )}
    </div>
  );
}
