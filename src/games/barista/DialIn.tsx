import { useCallback, useEffect, useRef, useState } from "react";
import { pick } from "../types";
import { Guide } from "./Guide";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";

const SPEED = 250; // 화면 1초 = 게임 속 1초를 250ms로 빠르게
const MAX_TRY = 4;
const MAX_SEC = 60;
const PRE_WET_SEC = 4;
type Today = { bean: string; weather: string; hint: string; offset: number };
/** 오늘의 원두와 날씨. offset이 클수록 물이 천천히 나와서 더 굵게 갈아야 한다 */
const TODAYS: Today[] = [
  { bean: "브라질 산토스 (볶은 지 3일)", weather: "☀️ 맑고 건조", hint: "갓 볶은 원두는 가스가 많아 물이 천천히 나와요. 평소보다 굵게.", offset: 2 },
  { bean: "에티오피아 예가체프 (볶은 지 10일)", weather: "🌧️ 비, 습함", hint: "습한 날엔 원두가 물기를 머금어 추출이 느려져요.", offset: 1 },
  { bean: "콜롬비아 수프리모 (볶은 지 7일)", weather: "⛅ 보통", hint: "딱 마시기 좋은 때예요. 중간 분쇄도부터 시도해 봐요.", offset: 0 },
  { bean: "과테말라 안티구아 (볶은 지 14일)", weather: "☀️ 맑음", hint: "볶은 지 오래된 원두는 가스가 빠져 물이 빨리 나와요. 조금 곱게.", offset: -1 },
  { bean: "케냐 AA (볶은 지 20일)", weather: "❄️ 춥고 건조", hint: "건조하고 오래된 원두는 물이 금방 빠져요. 곱게 갈아요.", offset: -2 },
];
type Try = { grind: number; sec: number; gram: number; taste: string; ok: boolean };

function taste(sec: number, gram: number) {
  const parts: string[] = [];
  if (sec < 22) parts.push("시고 싱거워요. 물이 너무 빨리 빠졌어요");
  else if (sec > 32) parts.push("쓰고 텁텁해요. 물이 너무 오래 머물렀어요");
  if (gram < 30) parts.push("양이 적어 너무 진해요");
  else if (gram > 42) parts.push("양이 많아 묽어요");
  return parts.length ? parts.join(", ") + "." : "새콤달콤 균형이 좋아요!";
}

function extractedGram(sec: number, flowTime: number) {
  return (Math.max(0, sec - PRE_WET_SEC) / flowTime) * 36;
}

export default function DialIn({ change, note, done, mem }: StageProps) {
  // 오늘 원두 상태: 날마다 다른 원두·날씨라 맞는 분쇄도가 달라진다
  const today = useRef<Today>((mem.dialToday as Today) ?? (mem.dialToday = pick(TODAYS))).current;
  const offset = today.offset;
  const [grind, setGrind] = useState(1);
  const [running, setRunning] = useState(false);
  const [sec, setSec] = useState(0);
  const [gram, setGram] = useState(0);
  const [tries, setTries] = useState<Try[]>([]);
  const t0 = useRef<number | null>(null);
  const finished = tries.some((t) => t.ok) || tries.length >= MAX_TRY;
  // 36g 나오는 데 걸리는 시간. 보통 날은 5(중간), 갓 볶은 날은 3(굵게), 오래된 날은 7(곱게)이 27초
  const shotTime = 9.5 + (grind + offset) * 3.5;
  const flowTime = shotTime - PRE_WET_SEC;

  const finishShot = useCallback((elapsed: number) => {
    if (t0.current === null) return;
    t0.current = null;
    const amount = extractedGram(elapsed, flowTime);
    setRunning(false);
    setSec(elapsed);
    setGram(amount);
    const s = Math.round(elapsed);
    const g = Math.round(amount);
    const ok = s >= 22 && s <= 32 && g >= 30 && g <= 42;
    const next = [...tries, { grind, sec: s, gram: g, taste: taste(s, g), ok }];
    setTries(next);
    change({ hp: -2 });
    if (ok) {
      change({ perf: next.length === 1 ? 15 : 10 });
      note("good", `${next.length}번 만에 원두 맛을 맞췄어요.`);
    } else if (next.length >= MAX_TRY) {
      change({ perf: -8, stress: 8 });
      note("bad", "오픈 전에 원두 맛을 맞추지 못했어요.");
    }
  }, [change, flowTime, grind, note, tries]);

  useEffect(() => {
    if (!running) return;
    const t = window.setInterval(() => {
      if (t0.current === null) return;
      const s = (Date.now() - t0.current) / SPEED;
      if (s >= MAX_SEC) {
        finishShot(MAX_SEC);
        return;
      }
      setSec(s);
      setGram(extractedGram(s, flowTime));
    }, 50);
    return () => window.clearInterval(t);
  }, [running, flowTime, finishShot]);

  const pull = () => {
    if (finished || t0.current !== null) return;
    setSec(0);
    setGram(0);
    t0.current = Date.now();
    setRunning(true);
  };

  const stop = () => {
    if (t0.current !== null) finishShot(Math.min(MAX_SEC, (Date.now() - t0.current) / SPEED));
  };

  const last = tries[tries.length - 1];
  const cupFill = Math.min(100, (gram / 50) * 100);

  return (
    <div className="flex flex-col gap-4">
      <Guide goal="22~32초 동안 30~42g의 에스프레소 뽑기. 분쇄도가 곱을수록 물이 천천히 나와요." />
      <div className="slide-in flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border-2 border-[#1B2559] bg-[#FFF7DF] px-4 py-3">
        <span className="font-bold">☕ 오늘의 원두</span>
        <span>{today.bean}</span>
        <span className="font-semibold">{today.weather}</span>
        <span className="w-full text-sm text-[#1B2559]/80">{today.hint}</span>
      </div>
      <Panel>
        <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-end">
          <div className="flex flex-col items-center">
            <div className="h-10 w-28 rounded-t-lg border-2 border-[#1B2559] bg-[#C9CED8]" aria-hidden />
            <div className={`h-6 w-1.5 ${running && sec > PRE_WET_SEC ? "bg-[#6B3E26]" : "bg-transparent"}`} aria-hidden />
            <div className="relative h-24 w-20 overflow-hidden rounded-b-2xl border-2 border-[#1B2559] bg-white" aria-hidden>
              <div className="absolute inset-x-0 border-t-2 border-dashed border-[#3A7BFF]" style={{ bottom: `${(36 / 50) * 100}%` }} />
              <div className="absolute inset-x-0 bottom-0 bg-[#6B3E26]" style={{ height: `${cupFill}%` }} />
            </div>
            <p className="mt-1 text-xs text-[#1B2559]/60">파란 선이 36g</p>
          </div>
          <div className="flex-1">
            <div className="flex gap-6 text-center sm:text-left">
              <div>
                <p className="text-sm text-[#1B2559]/70">추출 시간</p>
                <p className="font-display text-4xl tabular-nums">{Math.floor(sec)}초</p>
              </div>
              <div>
                <p className="text-sm text-[#1B2559]/70">나온 양</p>
                <p className="font-display text-4xl tabular-nums">{Math.round(gram)}g</p>
              </div>
            </div>
            <p className="mt-2 text-sm text-[#1B2559]/70">목표: 22~32초 동안 30~42g. 화면 시계는 실제보다 빨리 흘러요.</p>
          </div>
        </div>

        <div className="mt-5">
          <label htmlFor="grind" className="font-semibold">
            원두 분쇄도: {grind} ({grind <= 3 ? "굵게" : grind >= 7 ? "곱게" : "중간"})
          </label>
          <input
            id="grind"
            type="range"
            min={1}
            max={9}
            value={grind}
            disabled={running || finished}
            onChange={(e) => setGrind(Number(e.target.value))}
            className="mt-2 w-full accent-[#3A7BFF]"
          />
          <div className="flex justify-between text-sm text-[#1B2559]/60">
            <span>굵게 (물이 빨리 빠져요)</span>
            <span>곱게 (물이 천천히 빠져요)</span>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-3">
          {running ? (
            <Btn tone="on" onClick={stop}>
              추출 멈추기
            </Btn>
          ) : !finished && (
            <Btn tone="primary" onClick={pull}>
              추출 시작 ({tries.length + 1}번째 / {MAX_TRY})
            </Btn>
          )}
        </div>
      </Panel>

      {last && (
        <Result key={tries.length} tone={last.ok ? "good" : "bad"} title={last.ok ? "맛이 딱 맞아요!" : `${tries.length}번째: 아직이에요`}>
          {last.sec}초, {last.gram}g. {last.taste}
          {!last.ok && !finished && (
            <p className="mt-1 font-semibold">
              {last.sec < 22 ? "원두를 더 곱게 갈아요." : last.sec > 32 ? "원두를 더 굵게 갈아요." : "시간은 좋아요. 파란 선 근처에서 멈춰요."}
            </p>
          )}
        </Result>
      )}

      {finished && (
        <Btn tone="primary" onClick={done} className="self-end">
          가게 문 열기
        </Btn>
      )}
    </div>
  );
}
