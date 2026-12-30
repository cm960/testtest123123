import { useEffect, useMemo, useRef, useState } from "react";
import { clamp, pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, Math as M } from "./Guide";
import { Kid, type Mood } from "./Kid";
import { questions, todayOf, type Bar } from "./data";

type Pupil = { look: number; mood: Mood; und: number; pace: number; since: number };
const SECONDS = 75; // 40분 수업
const WRITE = 15; // 쉬지 않고 쓰면 진도를 다 나가는 시간(2026-12-30 사용자 요청으로 30→15, 2배 빠르게)
const HANDS = [20, 48, 76]; // 이 진도에서 한 명씩 손을 든다

function Strip({ bar }: { bar: Bar }) {
  const total = bar.parts.reduce((a, b) => a + b, 0);
  const width = 200 * (bar.len ?? 1);
  let x = 2;
  return (
    <svg viewBox="0 0 204 30" className="block w-full max-w-60" aria-hidden>
      {bar.parts.map((p, i) => {
        const w = (p / total) * width;
        const r = <rect key={i} x={x} y="3" width={w} height="24" fill={i < bar.fill ? "#FFC93C" : "#fff"} stroke="#1B2559" strokeWidth="2.5" />;
        x += w;
        return r;
      })}
    </svg>
  );
}

/** 진도만큼 왼쪽부터 글씨가 써지는 칠판. 줄 너비가 글씨 너비와 같아야(w-fit) 빈 구간 없이 써진다. */
function Board({ progress, writing }: { progress: number; writing: boolean }) {
  const part = (i: number) => clamp((progress - i * 33.4) * 3);
  const show = (i: number) => ({ clipPath: `inset(-10% ${100 - part(i)}% -10% 0)` });
  return (
    <div className="relative rounded-2xl border-[6px] border-[#B07A3F] bg-[#2F6B55] px-4 py-3 text-white outline-2 outline-[#1B2559]">
      <p className="w-fit font-semibold" style={show(0)}>오늘 배울 것: 분모가 같은 분수의 덧셈</p>
      <div className="my-2 flex w-60 max-w-full" style={show(1)} aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <span key={i} className={`h-7 flex-1 border-2 border-white ${i === 0 ? "bg-[#FFC93C]" : i < 3 ? "bg-[#FF9C8C]" : ""}`} />
        ))}
      </div>
      <p className="w-fit text-xl font-bold" style={show(2)}><M text="1/5 + 2/5 = 3/5" /></p>
      <span className="absolute right-3 bottom-2 text-sm font-semibold tabular-nums">진도 {Math.floor(progress)}%{writing ? " 쓰는 중" : ""}</span>
    </div>
  );
}

export default function Lesson({ stats, change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const qs = useMemo(() => shuffle(questions).slice(0, 3).map((q) => ({ ...q, options: shuffle(q.options) })), []);
  const tired = useRef(stats.hp < 30).current;
  const g = useRef({
    kids: Array.from({ length: 8 }, (_, i): Pupil => ({ look: i * 5 + 1, mood: "ok", und: 0, pace: 0.65 + Math.random() * 0.4, since: 0 })),
    t: 0,
    progress: 0,
    spawn: 3,
    hands: 0,
    asked: 0,
    right: 0,
    caught: 0,
  }).current;
  const [, draw] = useState(0);
  const [writing, setWriting] = useState(false);
  const [phase, setPhase] = useState<"ready" | "run" | "ask" | "end">("ready");
  const [asker, setAsker] = useState(0);
  const [choice, setChoice] = useState<number | null>(null);
  const [result, setResult] = useState<{ und: number; waiting: number } | null>(null);
  const over = useRef(false);

  const finish = () => {
    if (over.current) return;
    over.current = true;
    setWriting(false);
    const und = Math.round(g.kids.reduce((s, k) => s + k.und, 0) / g.kids.length);
    const waiting = g.kids.filter((k) => k.mood === "hand").length;
    const full = g.progress >= 100;
    change({
      perf: (und >= 75 ? 8 : und >= 55 ? 3 : -6) + (full ? 3 : -4),
      hp: -10,
      stress: und >= 75 && full ? 3 : 8,
    });
    if (und >= 75) note("good", "아이들을 살피면서 가르쳐 대부분이 분수를 이해했어요.");
    else note("bad", "진도를 나가는 동안 수업을 놓친 아이가 있었어요.");
    if (!full) note("bad", "수업 시간이 모자라 진도를 다 나가지 못했어요.");
    if (waiting) note("bad", "손을 든 아이의 질문을 받지 못하고 수업이 끝났어요.");
    note("hard", "칠판에 쓰면서 동시에 아이들 모두를 살펴야 했어요.");
    setResult({ und, waiting });
    setPhase("end");
  };

  useEffect(() => {
    if (phase !== "run") return;
    const dt = 0.1;
    const timer = window.setInterval(() => {
      g.t += dt;
      if (writing) {
        g.progress = Math.min(100, g.progress + (dt / WRITE) * 100);
        g.kids.forEach((k) => {
          if (k.mood === "ok") k.und = clamp(k.und + (dt / WRITE) * 100 * k.pace);
          else if (k.mood === "hand") k.und = clamp(k.und + (dt / WRITE) * 40);
        });
      }
      g.spawn -= dt * (writing ? 1 : 0.6) * (tired ? 1.25 : 1); // 2026-12-30 사용자 요청: 딴짓·조는 빈도 높임(every도 줄임)
      const calm = g.kids.filter((k) => k.mood === "ok");
      if (g.spawn <= 0 && calm.length) {
        const k = pick(calm);
        k.mood = Math.random() < day.sleepy ? "sleepy" : "play";
        k.since = g.t;
        g.spawn = day.every * (0.8 + Math.random() * 0.4);
      }
      // 내버려 둔 장난은 옆자리로 번진다
      g.kids.forEach((k, i) => {
        if (k.mood !== "play" || g.t - k.since < 6) return;
        k.since = g.t;
        const near = [i % 4 ? i - 1 : -1, i % 4 < 3 ? i + 1 : -1].map((n) => g.kids[n]).find((n) => n?.mood === "ok");
        if (near) {
          near.mood = "play";
          near.since = g.t;
        }
      });
      if (g.hands < HANDS.length && g.progress >= HANDS[g.hands]) {
        const k = pick(calm.filter((c) => c.mood === "ok").length ? calm.filter((c) => c.mood === "ok") : g.kids.filter((c) => c.mood !== "hand"));
        k.mood = "hand";
        g.hands++;
      }
      const handsUp = g.kids.some((k) => k.mood === "hand");
      if (g.t >= SECONDS || (g.progress >= 100 && !handsUp)) finish();
      else draw((n) => n + 1);
    }, 100);
    return () => window.clearInterval(timer);
  });

  // 버튼 밖에서 손을 떼거나 창을 벗어나도 쓰기를 멈춘다
  useEffect(() => {
    const stop = () => setWriting(false);
    window.addEventListener("pointerup", stop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("blur", stop);
    return () => {
      window.removeEventListener("pointerup", stop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("blur", stop);
    };
  }, []);

  const tapKid = (i: number) => {
    const k = g.kids[i];
    if (phase !== "run" || writing || k.mood === "ok") return;
    if (k.mood === "hand") {
      setAsker(i);
      setChoice(null);
      setPhase("ask");
      return;
    }
    k.mood = "ok";
    g.caught++;
    draw((n) => n + 1);
  };

  const q = qs[Math.min(g.asked, qs.length - 1)];
  const answer = (i: number) => {
    setChoice(i);
    const ok = q.options[i].ok;
    g.kids.forEach((k) => (k.und = clamp(k.und + (ok ? 4 : -5))));
    if (ok) {
      g.right++;
      g.kids[asker].und = clamp(g.kids[asker].und + 15);
    }
    change(ok ? { perf: 3 } : { perf: -3, stress: 3 });
    if (ok) note("good", "아이의 질문에 그림으로 쉽게 설명했어요.");
    else note("bad", "아이의 질문에 헷갈리게 답했어요.");
  };
  const back = () => {
    g.kids[asker].mood = "ok";
    g.asked++;
    setPhase("run");
  };

  const off = g.kids.filter((k) => k.mood === "play" || k.mood === "sleepy").length;
  const noise = off === 0 ? "조용해요" : off < 3 ? "소곤소곤" : off < 5 ? "웅성웅성" : "시끌시끌";
  const minute = Math.min(40, Math.round((g.t / SECONDS) * 40));

  if (phase === "end" && result) {
    const good = result.und >= 75 && g.progress >= 100;
    return (
      <div className="flex flex-col gap-4">
        <Result tone={good ? "good" : result.und < 55 ? "bad" : "info"} title={`반 아이들 이해 ${result.und}%`}>
          진도 {Math.floor(g.progress)}%, 질문 {g.right}개를 잘 풀어 줬고, 딴짓하는 아이를 {g.caught}번 다시 데려왔어요.
          {result.waiting ? " 손을 든 채 끝난 아이가 있어요." : ""}
        </Result>
        <Panel>
          <p className="font-bold">아이마다 이해한 만큼이 달라요</p>
          <div className="mt-3 grid grid-cols-4 gap-3">
            {g.kids.map((k, i) => (
              <div key={i} className="text-center">
                <Kid look={k.look} mood={k.und >= 70 ? "smile" : k.und >= 45 ? "ok" : "sad"} className="mx-auto h-16" />
                <span className={`font-semibold tabular-nums ${k.und >= 70 ? "text-[#1E8E55]" : k.und >= 45 ? "text-[#8A6100]" : "text-[#E0412E]"}`}>{Math.round(k.und)}%</span>
              </div>
            ))}
          </div>
        </Panel>
        <Callout title="실제로는 이래요">한 교실에는 배우는 속도가 다른 아이들이 함께 있어요. 그래서 교사는 진도만 나가지 않고, 눈을 맞추고 질문을 받으며 누가 놓쳤는지 계속 살펴요.</Callout>
        <Btn tone="primary" className="self-end" onClick={done}>수업 마치기</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="40분 안에 진도 100%, 놓치는 아이 없이." />
      <div className="flex items-center justify-between font-semibold">
        <span className={off >= 3 ? "text-[#E0412E]" : ""}>교실 소리: {noise}</span>
        <span className="font-display text-xl tabular-nums">{minute} / 40분</span>
      </div>
      <Board progress={g.progress} writing={writing} />

      {phase === "ask" ? (
        <Panel className="slide-in">
          <div className="flex items-center gap-3">
            <Kid look={g.kids[asker].look} mood="hand" className="w-16 shrink-0" />
            <p className="text-lg font-bold leading-relaxed">"<M text={q.ask} />"</p>
          </div>
          {choice === null ? (
            <>
              <p className="mt-3 font-semibold">어떻게 설명할까요?</p>
              <div className="mt-2 grid gap-3">
                {q.options.map((o, i) => (
                  <Btn key={i} className="flex flex-col gap-2 text-left" onClick={() => answer(i)}>
                    {o.bars?.map((b, k) => <Strip key={k} bar={b} />)}
                    <span>{o.text}</span>
                  </Btn>
                ))}
              </div>
            </>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              <Result tone={q.options[choice].ok ? "good" : "bad"}><M text={q.options[choice].why} /></Result>
              <Btn tone="primary" className="self-end" onClick={back}>수업 계속하기</Btn>
            </div>
          )}
        </Panel>
      ) : (
        <>
          <div className="relative overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-[#F6E7CF] p-3 shadow-[4px_4px_0_#1B2559]">
            <div className={`grid grid-cols-4 gap-2 ${writing ? "blur-md" : ""}`}>
              {g.kids.map((k, i) => (
                <button
                  key={i}
                  onClick={() => tapKid(i)}
                  data-mood={k.mood}
                  aria-label={`${i + 1}번 아이, ${writing ? "지금은 안 보여요" : k.mood === "hand" ? "손을 들었어요" : k.mood === "play" ? "장난치고 있어요" : k.mood === "sleepy" ? "졸고 있어요" : "듣고 있어요"}`}
                  className="flex h-24 flex-col items-center justify-end rounded-xl hover:bg-white/50 focus-visible:outline-3 focus-visible:outline-[#3A7BFF] sm:h-28"
                >
                  <Kid look={k.look} mood={k.mood} className="h-20 sm:h-24" />
                  <span className="h-3 w-full rounded-t-md border-t-2 border-[#1B2559] bg-[#E3B778]" />
                </button>
              ))}
            </div>
            {writing && (
              <p className="absolute inset-0 grid place-items-center bg-[#1B2559]/45 text-center font-display text-xl text-white">등 뒤가 안 보여요</p>
            )}
          </div>
          {phase === "ready" ? (
            <>
              <p className="font-semibold">버튼을 누르는 동안 칠판에 써요. 손을 떼고 뒤돌아, 딴짓하거나 손 든 아이를 눌러요.</p>
              <Btn tone="primary" className="self-center px-10 text-lg" onClick={() => setPhase("run")}>수업 종이 울렸어요</Btn>
            </>
          ) : (
            <button
              type="button"
              onPointerDown={(e) => {
                e.preventDefault();
                setWriting(true);
              }}
              onContextMenu={(e) => e.preventDefault()}
              onKeyDown={(e) => {
                if (e.key !== " " && e.key !== "Enter") return;
                e.preventDefault();
                setWriting(true);
              }}
              onKeyUp={() => setWriting(false)}
              onBlur={() => setWriting(false)}
              disabled={g.progress >= 100}
              className={`touch-none select-none rounded-3xl border-2 border-[#1B2559] py-6 font-display text-2xl focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${g.progress >= 100 ? "bg-white" : writing ? "translate-y-1 bg-[#1B2559] text-white" : "bg-[#3A7BFF] text-white shadow-[4px_4px_0_#1B2559]"}`}
            >
              {g.progress >= 100 ? "다 썼어요. 손 든 아이를 봐요" : writing ? "손을 떼면 뒤돌아봐요" : "꾹 눌러 칠판에 쓰기"}
            </button>
          )}
        </>
      )}
    </div>
  );
}
