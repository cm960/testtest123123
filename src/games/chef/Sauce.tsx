import { useMemo, useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide } from "./Parts";

type Taste = "salt" | "sweet" | "hot";
type Mix = Record<Taste, number>;
const axes: { id: Taste; name: string }[] = [
  { id: "salt", name: "짠맛" },
  { id: "sweet", name: "단맛" },
  { id: "hot", name: "매운맛" },
];
const jars: { name: string; add: Mix; color: string; hint: string }[] = [
  { name: "간장", add: { salt: 1, sweet: 0, hot: 0 }, color: "#5A3325", hint: "짠맛" },
  { name: "설탕", add: { salt: 0, sweet: 1, hot: 0 }, color: "#FFFFFF", hint: "단맛" },
  { name: "고춧가루", add: { salt: 0, sweet: 0, hot: 1 }, color: "#D8412F", hint: "매운맛" },
  { name: "고추장", add: { salt: 1, sweet: 0, hot: 1 }, color: "#A62B22", hint: "짠맛, 매운맛" },
  { name: "물", add: { salt: -1, sweet: -1, hot: -1 }, color: "#BFE3FA", hint: "모두 옅게" },
];
const SIPS = 5;
const roll = (lo: number, hi: number) => lo + Math.floor(Math.random() * (hi - lo + 1));

export default function Sauce({ change, note, done, mem }: StageProps) {
  const goal = useMemo<Mix>(() => ({ salt: roll(5, 8), sweet: roll(4, 7), hot: roll(4, 8) }), []);
  const [mix, setMix] = useState<Mix>(() => ({ salt: roll(1, 3), sweet: roll(0, 2), hot: roll(0, 2) }));
  const [sips, setSips] = useState(SIPS);
  const [told, setTold] = useState<Mix | null>(null);
  const [stale, setStale] = useState(false);
  const [drop, setDrop] = useState<{ n: number; color: string } | null>(null);
  const [end, setEnd] = useState<number | null>(null);

  const add = (j: (typeof jars)[number]) => {
    setMix((m) => ({ salt: Math.max(0, m.salt + j.add.salt), sweet: Math.max(0, m.sweet + j.add.sweet), hot: Math.max(0, m.hot + j.add.hot) }));
    setStale(true);
    setDrop((d) => ({ n: (d?.n ?? 0) + 1, color: j.color }));
  };
  const taste = () => {
    setSips((n) => n - 1);
    setTold({ salt: mix.salt - goal.salt, sweet: mix.sweet - goal.sweet, hot: mix.hot - goal.hot });
    setStale(false);
  };
  const finish = () => {
    const off = axes.reduce((s, a) => s + Math.abs(mix[a.id] - goal[a.id]), 0);
    setEnd(off);
    setTold({ salt: mix.salt - goal.salt, sweet: mix.sweet - goal.sweet, hot: mix.hot - goal.hot });
    setStale(false);
    change({ perf: off <= 1 ? 10 : off <= 3 ? 3 : -8, stress: off <= 1 ? 1 : 5, hp: -1 });
    if (off <= 1) note("good", "맛을 보며 양념 간을 맞췄어요.");
    if (off > 3) note("bad", "간이 안 맞는 양념을 썼어요.");
  };

  // 아주 어긋난 정도는 말로, 방향은 눈금으로만 알려 준다
  const word = (a: (typeof axes)[number]) => {
    if (!told) return "아직 몰라요";
    const d = told[a.id];
    return d === 0 ? "딱 좋아요" : `${Math.abs(d) >= 3 ? "많이 " : Math.abs(d) === 1 ? "살짝 " : ""}${d < 0 ? "부족해요" : "강해요"}`;
  };
  const pot = `rgb(${Math.max(90, 205 - mix.salt * 12)} ${Math.max(35, 150 - mix.hot * 12 - mix.salt * 4)} ${Math.max(28, 105 - mix.hot * 9)})`;

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="제육볶음 양념의 세 가지 맛을 맞춰요." />
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel className="flex flex-col items-center justify-center !p-3">
          <svg viewBox="0 0 120 84" className="w-full max-w-64" aria-hidden>
            <g stroke="#1B2559" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
              <path d="M10 34 Q14 78 60 78 Q106 78 110 34 Z" fill="#DDE3EE" />
              <ellipse cx={60} cy={34} rx={50} ry={14} fill="#F4F6FA" />
              <ellipse cx={60} cy={36} rx={42} ry={10} fill={pot} style={{ transition: "fill .4s" }} />
              {drop && <circle key={drop.n} cx={60} cy={34} r={5} fill={drop.color} className="chef-drop" />}
              <path d="M78 34 L104 6" strokeWidth={7} />
              <path d="M78 34 L104 6" stroke="#C98F55" strokeWidth={3.4} />
            </g>
          </svg>
          <p className="text-sm text-[#1B2559]/70">{sips > 0 ? `맛보기 ${sips}번 남음` : "혀가 얼얼해 더는 맛을 못 봐요"}</p>
        </Panel>
        <Panel className={`flex flex-col justify-center gap-4 ${stale && told ? "opacity-60" : ""}`}>
          {axes.map((a) => {
            const d = told ? Math.max(-4, Math.min(4, told[a.id])) : null;
            return (
              <div key={a.id} data-taste={a.id} data-off={told && !stale ? told[a.id] : ""}>
                <div className="flex justify-between text-sm">
                  <b>{a.name}</b>
                  <span>{word(a)}</span>
                </div>
                <div className="relative mt-1.5 h-4 rounded-full border-2 border-[#1B2559] bg-white">
                  <span className="absolute inset-y-0 left-[44%] w-[12%] bg-[#8ADBA9]" />
                  {d !== null && <span className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#1B2559] bg-[#FF9F45] transition-[left] duration-300" style={{ left: `${50 + d * 11}%` }} />}
                </div>
              </div>
            );
          })}
          {stale && told && <p className="text-sm font-semibold">양념을 더 넣기 전의 맛이에요</p>}
        </Panel>
      </div>
      {end === null ? (
        <>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-5">
            {jars.map((j) => (
              <Btn key={j.name} className="flex flex-col items-center gap-1 !px-1" onClick={() => add(j)}>
                <span className="size-6 rounded-full border-2 border-[#1B2559]" style={{ background: j.color }} aria-hidden />
                <span>{j.name}</span>
                <span className="text-xs font-normal">{j.hint}</span>
              </Btn>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Btn onClick={taste} disabled={!sips || (told !== null && !stale)}>맛보기</Btn>
            <Btn tone="primary" onClick={finish} disabled={!told}>양념 완성하기</Btn>
          </div>
        </>
      ) : (
        <>
          <Result tone={end <= 1 ? "good" : end <= 3 ? "info" : "bad"} title={end <= 1 ? "간이 딱 맞아요" : end <= 3 ? "조금 아쉬운 맛이에요" : "주방장이 다시 만들었어요"}>
            {end === 0 ? "세 가지 맛이 모두 맞았어요" : axes.filter((a) => told![a.id]).map((a) => `${a.name}이 ${word(a)}`).join(", ")}
          </Result>
          <Callout title="실제로는 이래요">간은 한 번에 넣지 않고 조금씩 더하며 맛을 봐요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>고기 재우기</Btn>
        </>
      )}
    </div>
  );
}
