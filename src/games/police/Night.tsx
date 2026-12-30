import { useMemo, useRef, useState, type PointerEvent as RPointerEvent } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const LIMIT = 40;
type Spot = { name: string; what: string; x: number; y: number; opts: { label: string; good: boolean; result: string }[] };
const SPOTS: Spot[] = [
  { name: "쓰러진 사람", what: "골목 바닥에 사람이 누워 있어요.", x: 0, y: 0, opts: [{ label: "말을 걸어 의식 확인, 안 깨면 119", good: true, result: "취한 분이었어요. 깨워서 집에 연락했어요." }, { label: "자는 것 같으니 두기", good: false, result: "새벽에 저체온으로 병원에 갔어요." }] },
  { name: "열린 가게 문", what: "불 꺼진 가게 문이 열려 있어요.", x: 0, y: 0, opts: [{ label: "안을 비추고 주인에게 전화", good: true, result: "주인이 깜빡했대요. 잠그고 갔어요." }, { label: "들어가서 둘러보기", good: false, result: "혼자 들어가다 안에 있던 사람과 마주쳤어요." }] },
  { name: "깨진 창문", what: "1층 창문이 깨져 있고 안이 어질러졌어요.", x: 0, y: 0, opts: [{ label: "만지지 않고 지원 요청, 현장 지키기", good: true, result: "과학수사팀이 와서 흔적을 찾았어요." }, { label: "유리 치우고 안에 들어가기", good: false, result: "발자국이 지워져 단서를 잃었어요." }] },
  { name: "혼자 있는 아이", what: "놀이터 벤치에 아이가 혼자 앉아 있어요.", x: 0, y: 0, opts: [{ label: "이름과 보호자 전화 묻고 함께 기다리기", good: true, result: "엄마가 10분 뒤 뛰어왔어요." }, { label: "집에 가라고 하기", good: false, result: "아이가 길을 잃었다는 신고가 들어왔어요." }] },
  { name: "싸우는 소리", what: "원룸에서 큰 소리가 나요.", x: 0, y: 0, opts: [{ label: "문 두드려 경찰임을 알리고 따로 이야기 듣기", good: true, result: "두 사람을 떼어 놓고 이야기를 들었어요." }, { label: "부부 싸움이니 지나가기", good: false, result: "30분 뒤 같은 집에서 다친 사람 신고가 왔어요." }] },
];

/** 어두운 골목을 손전등으로 비춰 살펴야 할 곳 4군데를 찾고, 찾을 때마다 할 일을 고른다. */
export default function Night({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const spots = useMemo(
    () => {
      const cells = shuffle([
        [16, 30], [50, 24], [84, 32], [20, 74], [55, 70], [86, 76],
      ]);
      return shuffle(SPOTS).slice(0, 4).map((s, i) => ({ ...s, x: cells[i][0] + Math.random() * 6 - 3, y: cells[i][1] + Math.random() * 6 - 3 }));
    },
    [],
  );
  const [phase, setPhase] = useState<"walk" | "act" | "end">("walk");
  const [found, setFound] = useState<number[]>([]);
  const [cur, setCur] = useState<number | null>(null);
  const [picked, setPicked] = useState<Record<number, boolean>>({});
  const [light, setLight] = useState<{ x: number; y: number } | null>(null);
  const lightRef = useRef<{ x: number; y: number } | null>(null);
  const t = useRef(0);
  const box = useRef<HTMLDivElement>(null);
  const [, draw] = useState(0);

  useTick(phase === "walk", 100, () => {
    t.current += 0.1;
    if (t.current >= LIMIT) finish(picked);
    draw((n) => n + 1);
  });

  const finish = (p: Record<number, boolean>) => {
    setPhase("end");
    const good = Object.values(p).filter(Boolean).length;
    const bad = Object.values(p).length - good;
    const missed = spots.length - Object.values(p).length;
    change({ perf: good * 4 - bad * 6 - missed * 4, hp: -7 - day.hp, stress: bad + missed > 1 ? 8 : 3 });
    if (missed === 0 && bad === 0) note("good", "밤 골목을 빠짐없이 살폈어요.");
    if (missed > 0) note("bad", `살필 곳 ${missed}군데를 지나쳤어요.`);
    if (bad > 0) note("bad", "현장에서 맞지 않는 판단을 했어요.");
    note("hard", "어두운 골목을 혼자 걸었어요.");
  };

  const move = (e: RPointerEvent<HTMLDivElement>) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    lightRef.current = { x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 };
    setLight(lightRef.current);
  };
  const tapSpot = (i: number) => {
    const l = lightRef.current;
    if (found.includes(i) || !l) return;
    const s = spots[i];
    if (Math.hypot(s.x - l.x, (s.y - l.y) * 0.75) > day.light / 4) return;
    setFound([...found, i]);
    setCur(i);
    setPhase("act");
  };
  const act = (good: boolean) => {
    const p = { ...picked, [cur!]: good };
    setPicked(p);
    setCur(null);
    if (found.length >= spots.length) finish(p);
    else setPhase("walk");
  };

  if (phase === "end") {
    const good = Object.values(picked).filter(Boolean).length;
    return (
      <div className="flex flex-col gap-4">
        <Result tone={good === spots.length ? "good" : good >= spots.length - 1 ? "info" : "bad"} title={`살핀 곳 ${found.length} / ${spots.length} · 바른 판단 ${good}`} emoji="🔦" />
        {found.map((i) => (
          <Callout key={i} tone={picked[i] ? "good" : "bad"} title={spots[i].name}>
            {spots[i].opts.find((o) => o.good === picked[i])!.result}
          </Callout>
        ))}
        <Callout title="실제로는">혼자 들어가지 않고, 먼저 알리고 지원을 불러요.</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          퇴근
        </Btn>
      </div>
    );
  }

  if (phase === "act" && cur !== null) {
    const s = spots[cur];
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal={s.name} />
        <Panel>
          <p className="text-lg">{s.what}</p>
          <div className="mt-3 flex flex-col gap-2">
            {s.opts.map((o) => (
              <Btn key={o.label} onClick={() => act(o.good)} className="text-left">
                {o.label}
              </Btn>
            ))}
          </div>
        </Panel>
      </div>
    );
  }

  const mask = light ? `radial-gradient(circle at ${light.x}% ${light.y}%, transparent ${day.light * 0.7}px, rgba(8,12,30,.97) ${day.light * 1.1}px)` : "rgba(8,12,30,.97)";
  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`살핀 곳 ${found.length} / ${spots.length}`} />
      <TimeBar left={LIMIT - t.current} total={LIMIT} />
      {found.length === 0 && <p className="text-sm text-[#1B2559]/70">손가락으로 골목을 비추고, 이상한 곳이 보이면 누르세요.</p>}
      <div
        ref={box}
        onPointerMove={move}
        onPointerDown={move}
        className="relative mx-auto aspect-[4/3] w-full max-w-[560px] touch-none select-none overflow-hidden rounded-3xl border-2 border-[#1B2559] shadow-[4px_4px_0_#1B2559]"
      >
        <svg viewBox="0 0 100 75" className="absolute inset-0 h-full w-full bg-[#4B5468]" aria-hidden>
          <rect x="0" y="40" width="100" height="10" fill="#6A7389" />
          {[2, 36, 70].map((x) => (
            <rect key={x} x={x} y="12" width="28" height="28" fill="#7A6652" stroke="#1B2559" strokeWidth="1" />
          ))}
          {[8, 20, 42, 54, 76, 88].map((x) => (
            <rect key={x} x={x} y="18" width="6" height="7" fill="#C9B46A" />
          ))}
          {[6, 40, 74].map((x) => (
            <rect key={x} x={x} y="56" width="24" height="19" fill="#8B7B6E" stroke="#1B2559" strokeWidth="1" />
          ))}
        </svg>
        {spots.map((s, i) => (
          <button
            key={s.name}
            type="button"
            onClick={() => tapSpot(i)}
            aria-label={s.name}
            className={`absolute -translate-x-1/2 -translate-y-1/2 text-2xl ${found.includes(i) ? "opacity-30" : ""}`}
            style={{ left: `${s.x}%`, top: `${s.y}%` }}
          >
            {s.name === "쓰러진 사람" ? "🧍" : s.name === "열린 가게 문" ? "🚪" : s.name === "깨진 창문" ? "🪟" : s.name === "혼자 있는 아이" ? "🧒" : "🏠"}
          </button>
        ))}
        <div className="pointer-events-none absolute inset-0" style={{ background: mask }} />
      </div>
    </div>
  );
}
