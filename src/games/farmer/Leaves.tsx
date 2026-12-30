import { useMemo, useRef, useState, type CSSProperties } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";
import "./fx.css";

type Kind = "ok" | "bug" | "mold" | "yellow";
const N = 12;
const LIMIT = 25;
const TRIES = 6;

const CARE: Record<Exclude<Kind, "ok">, { name: string; what: string; opts: { label: string; good: boolean; result: string }[]; real: string }> = {
  bug: {
    name: "진딧물",
    what: "잎 뒷면에 작은 벌레가 붙어 있어요.",
    opts: [
      { label: "끈끈이 트랩 걸고 천적 풀기", good: true, result: "며칠 뒤 벌레가 줄었어요." },
      { label: "아무 약이나 진하게 뿌리기", good: false, result: "잎이 타고, 수확 전 약이라 팔 수 없게 됐어요." },
    ],
    real: "약은 작물과 시기에 맞는 것만, 적힌 양대로.",
  },
  mold: {
    name: "잿빛곰팡이",
    what: "잎에 갈색 반점과 회색 가루가 있어요.",
    opts: [
      { label: "병든 잎 따서 밖에 버리고 환기", good: true, result: "번지는 걸 막았어요." },
      { label: "물을 더 줘서 씻어 내기", good: false, result: "습해져서 옆 포기까지 번졌어요." },
    ],
    real: "곰팡이는 습기를 좋아해요. 병든 잎은 하우스 밖으로.",
  },
  yellow: {
    name: "양분 부족",
    what: "아래 잎부터 노랗게 변해요.",
    opts: [
      { label: "양분(비료) 물에 타서 주기", good: true, result: "새 잎이 초록으로 났어요." },
      { label: "노란 잎만 다 따기", good: false, result: "잎을 잃어 열매가 작아졌어요." },
    ],
    real: "아래 잎부터 노래지면 양분이 모자란 신호예요.",
  },
};

/** 평소와 다른 포기 찾기 → 증상마다 알맞은 돌봄 고르기 */
export default function Leaves({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const plants = useMemo(() => {
    const sick: Kind[] = [];
    const n = 4;
    for (let i = 0; i < n; i++) sick.push(Math.random() < day.mold ? "mold" : Math.random() < 0.55 ? "bug" : "yellow");
    const arr: Kind[] = [...sick, ...Array.from({ length: N - n }, () => "ok" as Kind)];
    return shuffle(arr);
  }, [day.mold]);
  const [phase, setPhase] = useState<"find" | "care" | "end">("find");
  const [found, setFound] = useState<boolean[]>(() => plants.map(() => false));
  const [tries, setTries] = useState(TRIES);
  const [wrong, setWrong] = useState<number[]>([]);
  const [over, setOver] = useState(false);
  const t = useRef(0);
  const [, draw] = useState(0);
  const [picked, setPicked] = useState<Record<string, number>>({});

  const sickCount = plants.filter((k) => k !== "ok").length;
  const foundCount = found.filter((f, i) => f && plants[i] !== "ok").length;

  useTick(phase === "find" && !over, 100, () => {
    t.current += 0.1;
    if (t.current >= LIMIT) setPhase("care");
    draw((n) => n + 1);
  });

  // 마지막에 고른 칸의 색과 효과가 보인 뒤 넘어간다
  useTick(over && phase === "find", 1000, () => setPhase("care"));

  const tap = (i: number) => {
    if (over || found[i] || wrong.includes(i)) return;
    if (plants[i] === "ok") {
      setWrong([...wrong, i]);
      const left = tries - 1;
      setTries(left);
      if (left <= 0) setOver(true);
      return;
    }
    const next = [...found];
    next[i] = true;
    setFound(next);
    if (next.filter((f, k) => f && plants[k] !== "ok").length === sickCount) setOver(true);
  };

  const foundKinds = Array.from(new Set(plants.filter((k, i) => k !== "ok" && found[i]))) as Exclude<Kind, "ok">[];
  const allPicked = foundKinds.every((k) => picked[k] !== undefined);

  const finish = () => {
    const good = foundKinds.filter((k) => CARE[k].opts[picked[k]].good).length;
    const bad = foundKinds.length - good;
    const missed = sickCount - foundCount;
    mem.leafMissed = missed;
    change({ perf: good * 5 - bad * 5 - missed * 4, hp: -4 - Math.round(day.hp / 2), stress: missed + bad > 1 ? 6 : 2 });
    if (missed === 0 && bad === 0) note("good", "병든 포기를 다 찾아 알맞게 돌봤어요.");
    if (missed > 0) note("bad", `병든 포기 ${missed}개를 못 봤어요.`);
    if (bad > 0) note("bad", "맞지 않는 처치를 했어요.");
    note("hard", "포기마다 쪼그려 앉아 잎 뒷면을 봤어요.");
    setPhase("end");
  };

  if (phase === "find")
    return (
      <div className="flex flex-col gap-3">
        <Guide mem={mem} goal={`평소와 다른 포기 ${foundCount} / ${sickCount}`} />
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <TimeBar left={LIMIT - t.current} total={LIMIT} />
          </div>
          <span className="text-sm font-semibold">남은 기회 {tries}</span>
        </div>
        <div className="grid grid-cols-4 gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#E8F4E0] p-3 shadow-[4px_4px_0_#1B2559]">
          {plants.map((k, i) => (
            <button
              key={i}
              type="button"
              onClick={() => tap(i)}
              aria-label={`${i + 1}번 포기${found[i] ? ", 찾았어요" : wrong.includes(i) ? ", 건강해요" : ""}`}
              className={`relative rounded-xl border-2 p-1 transition-colors focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${found[i] ? "leaf-hit z-10 border-[#1E8E55] bg-[#7FDCA4]" : wrong.includes(i) ? "shake border-[#C22F1D] bg-[#FF9A8C]" : "border-[#1B2559] bg-white"}`}
            >
              <Plant kind={k} />
              {found[i] && <Burst />}
              {(found[i] || wrong.includes(i)) && <Mark ok={found[i]} />}
            </button>
          ))}
        </div>
      </div>
    );

  if (phase === "care")
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal="증상마다 알맞은 돌봄 고르기" />
        {foundCount < sickCount && (
          <Callout tone="bad" title={`못 찾은 포기 ${sickCount - foundCount}개`}>
            못 본 병은 며칠 뒤 옆 포기로 번져요.
          </Callout>
        )}
        {foundKinds.length === 0 && <Panel>찾은 포기가 없어요.</Panel>}
        {foundKinds.map((k) => (
          <Panel key={k}>
            <div className="flex items-center gap-3">
              <Plant kind={k} size={44} />
              <div>
                <p className="font-bold">{CARE[k].name}</p>
                <p className="text-sm text-[#1B2559]/80">{CARE[k].what}</p>
              </div>
            </div>
            <div className="mt-3 flex flex-col gap-2">
              {CARE[k].opts.map((o, j) => (
                <Btn key={j} tone={picked[k] === j ? "on" : "plain"} onClick={() => setPicked({ ...picked, [k]: j })} className="text-left">
                  {o.label}
                </Btn>
              ))}
            </div>
          </Panel>
        ))}
        <Btn tone="primary" disabled={!allPicked} onClick={finish} className="self-end">
          돌보기
        </Btn>
      </div>
    );

  const good = foundKinds.filter((k) => CARE[k].opts[picked[k]].good).length;
  const missed = sickCount - foundCount;
  return (
    <div className="flex flex-col gap-4">
      <Result tone={missed === 0 && good === foundKinds.length ? "good" : missed + (foundKinds.length - good) <= 1 ? "info" : "bad"} title={`찾음 ${foundCount}/${sickCount} · 알맞은 돌봄 ${good}/${foundKinds.length}`} emoji="🌱" />
      {foundKinds.map((k) => (
        <Callout key={k} tone={CARE[k].opts[picked[k]].good ? "good" : "bad"} title={CARE[k].name}>
          {CARE[k].opts[picked[k]].result} {CARE[k].real}
        </Callout>
      ))}
      <Btn tone="primary" onClick={done} className="self-end">
        다음
      </Btn>
    </div>
  );
}

function Mark({ ok }: { ok: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className="num-pop absolute right-1 top-1 h-6 w-6">
      <circle cx="12" cy="12" r="11" fill={ok ? "#1E8E55" : "#C22F1D"} />
      <path d={ok ? "M7 12.5 L10.5 16 L17 8.5" : "M8 8 L16 16 M16 8 L8 16"} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** 맞게 찾은 칸에서 고리와 잎 조각이 퍼진다 */
function Burst() {
  return (
    <span aria-hidden className="pointer-events-none absolute inset-0">
      <span className="leaf-ring absolute inset-0 rounded-xl border-4 border-[#1E8E55]" />
      {Array.from({ length: 8 }, (_, i) => (
        <span key={i} className="leaf-bit absolute left-1/2 top-1/2 -ml-1 -mt-1.5 h-3 w-2 rounded-full" style={{ "--a": `${i * 45}deg`, background: i % 2 ? "#FFC93C" : "#1E8E55" } as CSSProperties} />
      ))}
    </span>
  );
}

/** 토마토 포기. 증상에 따라 잎이 달라진다 */
function Plant({ kind, size = 64 }: { kind: Kind; size?: number }) {
  const leaf = kind === "yellow" ? "#D9C24A" : "#5F8A52";
  const lowLeaf = kind === "yellow" ? "#E0B83A" : "#5F8A52";
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden className="mx-auto block">
      <rect x="18" y="52" width="28" height="8" rx="2" fill="#C9A27A" stroke="#1B2559" strokeWidth="1.5" />
      <path d="M32 52 V14" stroke="#3E6238" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="20" cy="42" rx="11" ry="5.5" fill={lowLeaf} stroke="#3E6238" strokeWidth="1.5" transform="rotate(-20 20 42)" />
      <ellipse cx="44" cy="36" rx="11" ry="5.5" fill={lowLeaf} stroke="#3E6238" strokeWidth="1.5" transform="rotate(20 44 36)" />
      <ellipse cx="22" cy="26" rx="10" ry="5" fill={leaf} stroke="#3E6238" strokeWidth="1.5" transform="rotate(-25 22 26)" />
      <ellipse cx="42" cy="20" rx="10" ry="5" fill="#5F8A52" stroke="#3E6238" strokeWidth="1.5" transform="rotate(25 42 20)" />
      <ellipse cx="32" cy="11" rx="7" ry="4.5" fill="#6FA35F" stroke="#3E6238" strokeWidth="1.5" />
      {kind === "bug" && (
        <g fill="#2B2F3A">
          <circle cx="16" cy="41" r="1.4" />
          <circle cx="21" cy="44" r="1.4" />
          <circle cx="26" cy="41" r="1.4" />
          <circle cx="40" cy="34" r="1.4" />
          <circle cx="46" cy="38" r="1.4" />
        </g>
      )}
      {kind === "mold" && (
        <g>
          <circle cx="19" cy="42" r="3" fill="#8A5A3C" />
          <circle cx="45" cy="36" r="2.6" fill="#8A5A3C" />
          <circle cx="23" cy="26" r="2.4" fill="#8A5A3C" />
          <circle cx="16" cy="40" r="1.6" fill="#D9D9D9" />
          <circle cx="48" cy="38" r="1.6" fill="#D9D9D9" />
        </g>
      )}
    </svg>
  );
}
