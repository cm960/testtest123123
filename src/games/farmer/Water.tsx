import { useRef, useState, type PointerEvent as RPointerEvent } from "react";
import type { StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, TimeBar, todayOf, useTick } from "./Parts";

const N = 12;
const LIMIT = 45;
const BAND = 0.1; // 알맞은 수분의 폭
const isWaterKey = (key: string) => key === " " || key === "Enter";

/** 호스를 꾹 눌러 고랑마다 물 주기. 파란 두 선 사이가 알맞음, 넘치면 뿌리가 썩는다. */
export default function Water({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [, draw] = useState(0);
  const g = useRef({
    wet: Array.from({ length: N }, () => 0.25 + Math.random() * 0.25),
    hold: -1,
    t: 0,
    over: Array.from({ length: N }, () => false),
    ended: false,
  }).current;
  const lo = day.need - BAND;
  const hi = day.need + BAND;
  const moisture = (w: number, i: number) => g.over[i] || w > hi ? "over" : w < lo ? "dry" : "ok";
  const counts = () => g.wet.reduce((total, w, i) => {
    total[moisture(w, i)]++;
    return total;
  }, { ok: 0, dry: 0, over: 0 });

  const water = (i: number) => {
    g.wet[i] = Math.min(1, g.wet[i] + 0.02);
    if (g.wet[i] > hi + 0.1) g.over[i] = true;
  };

  const start = (i: number) => {
    if (g.ended || g.hold === i) return;
    g.hold = i;
    water(i);
    draw((n) => n + 1);
  };

  const stop = (i: number) => {
    if (g.hold === i) g.hold = -1;
  };

  const finish = () => {
    if (g.ended) return;
    g.ended = true;
    setPhase("end");
    g.hold = -1;
    const { ok, dry, over } = counts();
    mem.waterOk = ok;
    change({ perf: ok >= 10 ? 14 : ok >= 7 ? 6 : -6, hp: -6 - day.hp, stress: ok >= 10 ? 2 : 6 });
    if (ok >= 10) note("good", "고랑마다 물을 알맞게 줬어요.");
    if (over >= 3) note("bad", `물을 너무 줘 ${over}고랑이 과습이에요.`);
    else if (dry >= 3) note("bad", `${dry}고랑이 말랐어요.`);
    note("hard", "해 뜨기 전부터 호스를 들고 다녔어요.");
  };

  useTick(phase === "run", 100, () => {
    if (g.ended) return;
    g.t += 0.1;
    for (let i = 0; i < N; i++) {
      if (i === g.hold) water(i);
      else g.wet[i] = Math.max(0, g.wet[i] - 0.00018 * day.dry);
    }
    if (g.t >= LIMIT) finish();
    draw((n) => n + 1);
  });

  const down = (i: number) => (e: RPointerEvent<HTMLButtonElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    start(i);
  };

  if (phase === "ready")
    return (
      <div className="flex flex-col gap-4">
        <Guide mem={mem} goal="고랑 12개 모두 파란 선 사이까지" />
        <Panel>
          <p className="text-sm text-[#1B2559]/70">오늘 날씨</p>
          <p className="font-display text-2xl">
            {day.emoji} {day.name}
          </p>
          <p className="mt-1">{day.line}</p>
        </Panel>
        <Btn tone="primary" onClick={() => setPhase("run")} className="self-end">
          호스 들기
        </Btn>
      </div>
    );

  const { ok, dry, over } = counts();

  if (phase === "end") {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={ok >= 10 ? "good" : ok >= 7 ? "info" : "bad"} title={`알맞음 ${ok} · 마름 ${dry} · 과습 ${over}`} emoji="🚿" />
        <Callout title="실제로는">{day.name === "장마" ? "비 오는 철엔 물을 줄여요. 과습이면 뿌리가 썩어요." : "물은 해 뜨기 전에 줘요. 낮에 주면 금방 마르고 잎이 데요."}</Callout>
        <Btn tone="primary" onClick={done} className="self-end">
          다음
        </Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <Guide mem={mem} goal={`파란 선 사이 ${ok} / ${N}`} />
      <TimeBar left={LIMIT - g.t} total={LIMIT} />
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-[#1B2559]/70">고랑을 꾹 누르면 물이 들어가요.</p>
        <Btn onClick={finish} className="px-3 py-1 text-sm">
          다 줬어요
        </Btn>
      </div>
      <div className="grid grid-cols-4 gap-2 rounded-3xl border-2 border-[#1B2559] bg-[#C9A27A] p-3 shadow-[4px_4px_0_#1B2559]">
        {g.wet.map((w, i) => {
          const state = moisture(w, i);
          const over = state === "over";
          return (
            <button
              key={i}
              type="button"
              onPointerDown={down(i)}
              onPointerUp={() => stop(i)}
              onPointerCancel={() => stop(i)}
              onLostPointerCapture={() => stop(i)}
              onKeyDown={(e) => {
                if (!isWaterKey(e.key)) return;
                e.preventDefault();
                if (!e.repeat) start(i);
              }}
              onKeyUp={(e) => {
                if (!isWaterKey(e.key)) return;
                e.preventDefault();
                stop(i);
              }}
              onBlur={() => stop(i)}
              onClick={(e) => {
                if (e.detail !== 0 || g.ended) return;
                water(i);
                draw((n) => n + 1);
              }}
              aria-label={`${i + 1}번 고랑, 수분 ${Math.round(w * 100)}%`}
              className={`relative h-24 touch-none select-none overflow-hidden rounded-xl border-2 ${over ? "border-[#E0412E]" : state === "ok" ? "border-[#1E8E55]" : "border-[#1B2559]"} bg-[#E8D3B4] focus-visible:outline-3 focus-visible:outline-[#3A7BFF]`}
            >
              <div className="absolute inset-x-0 bottom-0 bg-[#6B4A2B] transition-[height] duration-100" style={{ height: `${w * 100}%`, opacity: 0.35 + w * 0.6 }} />
              <div className="absolute inset-x-0 border-t-2 border-dashed border-[#3A7BFF]" style={{ bottom: `${hi * 100}%` }} />
              <div className="absolute inset-x-0 border-t-2 border-dashed border-[#3A7BFF]" style={{ bottom: `${lo * 100}%` }} />
              <svg viewBox="0 0 40 40" className="absolute left-1/2 top-1 h-10 w-10 -translate-x-1/2" aria-hidden>
                <path d="M20 36 V14" stroke="#3E6238" strokeWidth="3" strokeLinecap="round" />
                <ellipse cx="12" cy="18" rx="7" ry="4" fill="#5F8A52" stroke="#3E6238" strokeWidth="1.5" transform="rotate(-25 12 18)" />
                <ellipse cx="28" cy="22" rx="7" ry="4" fill="#5F8A52" stroke="#3E6238" strokeWidth="1.5" transform="rotate(25 28 22)" />
                <ellipse cx="20" cy="10" rx="5" ry="3.5" fill="#6FA35F" stroke="#3E6238" strokeWidth="1.5" />
              </svg>
              {g.hold === i && <div className="absolute inset-0 animate-pulse bg-[#3A7BFF]/15" />}
              {over && <span className="absolute inset-x-0 bottom-1 text-center text-xs font-bold text-[#E0412E]">과습</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
