import { useState } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";

type Spot = { id: string; emoji: string; name: string; x: number; y: number; ok: boolean; clue: string };
const spots: Spot[] = [
  { id: "pan", emoji: "🍳", name: "가스레인지 위 냄비", x: 22, y: 58, ok: true, clue: "냄비 안이 새까맣고, 위쪽 벽에 그을음이 부채꼴로 번졌어요." },
  { id: "plug", emoji: "🔌", name: "멀티탭", x: 80, y: 78, ok: false, clue: "플러그가 뽑혀 있고 그을음도 옅어요. 여기서 시작된 건 아니에요." },
  { id: "candle", emoji: "🕯️", name: "식탁 위 초", x: 60, y: 62, ok: false, clue: "초는 새것 그대로예요. 켜진 적이 없어요." },
  { id: "curtain", emoji: "🪟", name: "창가 커튼", x: 82, y: 28, ok: false, clue: "커튼은 탔지만 그을음이 위에서 아래로 번졌어요. 불이 옮겨붙은 거예요." },
  { id: "fridge", emoji: "🧊", name: "냉장고", x: 48, y: 30, ok: false, clue: "겉만 그을렸고 안쪽은 멀쩡해요." },
];
const MAX_TRIES = 3;

export default function Investigate({ change, note, done, mem }: StageProps) {
  const [tries, setTries] = useState<string[]>([]);
  const [found, setFound] = useState(false);
  const [last, setLast] = useState<Spot | null>(null);
  const [hint, setHint] = useState(false);
  const over = found || tries.length >= MAX_TRIES;

  const tap = (s: Spot) => {
    if (over || tries.includes(s.id)) return;
    const t = [...tries, s.id];
    setTries(t);
    setLast(s);
    if (s.ok) {
      setFound(true);
      mem.fireCause = "주방 기름 냄비";
      change({ perf: t.length === 1 ? 10 : 6, hp: -2 });
      note("good", t.length === 1 ? "그을음 자국을 보고 불이 시작된 곳을 한 번에 찾았어요." : "불이 시작된 곳을 찾아 원인을 밝혔어요.");
    } else {
      change({ perf: -2, hp: -1 });
      if (t.length >= MAX_TRIES) {
        mem.fireCause = "주방 기름 냄비";
        change({ stress: 4 });
        note("bad", "불이 시작된 곳을 찾지 못해 조사관이 다시 조사했어요.");
      }
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="font-bold">🔍 그을음이 가장 진한 곳을 찾아 눌러요 (기회 {MAX_TRIES - tries.length}번)</p>

      <div className="relative overflow-hidden rounded-3xl border-2 border-[#1B2559] shadow-[4px_4px_0_#1B2559]" style={{ aspectRatio: "4 / 3", background: "linear-gradient(#DCCBB3 0 55%, #A98A6A 55% 100%)" }}>
        {/* 그을음: 냄비 위에서 부채꼴로 번짐 */}
        <div className="pointer-events-none absolute inset-0" style={{ background: "radial-gradient(ellipse 34% 60% at 22% 40%, rgba(20,20,25,.85), rgba(20,20,25,.45) 50%, transparent 75%), radial-gradient(ellipse 60% 30% at 50% 0%, rgba(20,20,25,.6), transparent 70%), radial-gradient(circle at 82% 30%, rgba(20,20,25,.35), transparent 30%)" }} />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-[55%] opacity-20" style={{ background: "repeating-linear-gradient(90deg, transparent 0 38px, #1B2559 38px 40px)" }} />
        <div className="pointer-events-none absolute top-[50%] left-[8%] h-[6%] w-[30%] rounded-md bg-[#3A3F55]" aria-hidden />
        <div className="pointer-events-none absolute top-[56%] left-[8%] h-[30%] w-[30%] rounded-b-md bg-[#5A607A]" aria-hidden />
        <div className="pointer-events-none absolute top-[52%] left-[44%] h-[6%] w-[36%] rounded-md bg-[#8B5A2B]" aria-hidden />
        <div className="pointer-events-none absolute top-[12%] left-[72%] h-[32%] w-[22%] rounded-md border-4 border-[#6B5B4A] bg-[#BFE3FF]" aria-hidden />
        <div className="pointer-events-none absolute top-[10%] left-[40%] h-[40%] w-[16%] rounded-lg bg-[#D8DDE8]" aria-hidden />

        {spots.map((s) => {
          const tried = tries.includes(s.id);
          const state = tried ? (s.ok ? "ok" : "no") : "idle";
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => tap(s)}
              disabled={over || tried}
              aria-label={`${s.name} 조사하기`}
              className={`absolute grid size-14 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border-2 text-3xl transition-transform focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${
                state === "ok" ? "result-in border-[#1E8E55] bg-[#1E8E55]" : state === "no" ? "border-[#E0412E] bg-[#FFE9E5] opacity-70" : "border-white/70 bg-white/20 hover:bg-white/40 active:scale-95"
              } ${!over && !tried ? "animate-pulse" : ""}`}
              style={{ left: `${s.x}%`, top: `${s.y}%`, animationDelay: `${s.x * 10}ms` }}
            >
              <span aria-hidden>{state === "no" ? "✖️" : s.emoji}</span>
            </button>
          );
        })}
        <span className="absolute right-2 bottom-2 rounded-md bg-[#1B2559]/80 px-2 py-0.5 text-xs font-bold text-white">3층 주방 · 진압 후</span>
      </div>

      {!over && (
        <div className="flex flex-wrap items-center gap-2">
          <Btn onClick={() => setHint(true)} className="px-3 py-2 text-sm" disabled={hint}>
            📞 신고 내용 다시 듣기
          </Btn>
          {hint && <span className="slide-in text-sm font-semibold break-keep">"주방에서 검은 연기가 나요! 탄 냄새도 심해요."</span>}
        </div>
      )}

      {last && !last.ok && !over && (
        <Result key={last.id} tone="info" title={`${last.name}: 여긴 아니에요`} emoji="🔍">
          {last.clue}
        </Result>
      )}

      {over && (
        <>
          {found ? (
            <Result tone="good" title="발화점 발견: 가스레인지 위 기름 냄비" emoji="🍳">
              {spots[0].clue}
            </Result>
          ) : (
            <Result tone="bad" title="이번엔 못 찾았어요" emoji="😮">
              불이 시작된 곳은 가스레인지 위 기름 냄비였어요. {spots[0].clue}
            </Result>
          )}
          <Callout title="실제로는 이래요">불이 시작된 곳은 가장 심하게 타고, 그 위로 그을음이 부채꼴(V자)로 번져요. 소방관과 화재 조사관은 이 자국을 따라 발화점을 찾아요.</Callout>
          <Btn tone="primary" onClick={done} className="self-end">
            소방서로 복귀하기
          </Btn>
        </>
      )}
    </div>
  );
}
