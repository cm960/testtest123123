import { useEffect, useMemo, useRef, useState } from "react";
import { clamp, pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide } from "./Guide";
import { Kid } from "./Kid";
import { quarrels } from "./data";

type Side = "a" | "b";
const TALK = 7; // 한 아이 이야기를 다 듣는 데 걸리는 시간(초)

export default function QuarrelStage({ change, note, done, mem }: StageProps) {
  const c = useMemo(() => pick(quarrels), []);
  const cards = useMemo(() => {
    let s = shuffle(c.order);
    while (s.every((x, i) => x === c.order[i])) s = shuffle(c.order);
    return s;
  }, [c]);
  const g = useRef({ heard: { a: 0, b: 0 }, anger: { a: 75, b: 75 }, bursts: 0 }).current;
  const [, draw] = useState(0);
  const [hold, setHold] = useState<Side | null>(null);
  const [burst, setBurst] = useState<Side | null>(null);
  const [phase, setPhase] = useState<"listen" | "order" | "say" | "end">("listen");
  const [picked, setPicked] = useState<string[]>([]);
  const [checked, setChecked] = useState(false);
  const [said, setSaid] = useState<number | null>(null);
  const left = useRef(false);

  const talks = useMemo(
    () =>
      shuffle([
        { label: "\"있었던 일은 이게 맞지? 그때 어떤 마음이었는지 서로 말해 보자\"", ok: true, res: "둘이 서로의 마음을 처음 알았어요. 먼저 \"미안해\"라는 말이 나왔어요." },
        { label: "\"둘 다 잘못했네. 얼른 악수하고 끝내자\"", ok: false, res: "악수는 했지만 둘 다 억울한 얼굴이에요. 하교할 때 또 다퉜어요." },
        { label: c.blame, ok: false, res: "한 아이가 \"선생님은 쟤 편만 들어요\" 하며 입을 닫았어요." },
      ]),
    [c],
  );

  useEffect(() => {
    if (phase !== "listen") return;
    const t = window.setInterval(() => {
      (["a", "b"] as Side[]).forEach((s) => {
        if (hold === s) {
          g.heard[s] = clamp(g.heard[s] + 10 / TALK);
          g.anger[s] = clamp(g.anger[s] - 1.1);
        } else g.anger[s] = clamp(g.anger[s] + (hold ? 0.6 : 0.2) * (g.heard[s] >= 100 ? 0.3 : 1));
        if (g.anger[s] >= 100) {
          g.anger[s] = 65;
          g.bursts++;
          setBurst(s);
          window.setTimeout(() => setBurst(null), 1500);
          change({ perf: -3, stress: 5 });
          note("bad", "한 아이 말만 오래 듣다가 다른 아이가 더 화가 났어요.");
        }
      });
      if (g.heard.a >= 100 && g.heard.b >= 100 && !left.current) {
        left.current = true;
        change({ hp: -4, perf: g.bursts ? 1 : 4 });
        if (!g.bursts) note("good", "다툰 두 아이의 말을 번갈아 끝까지 들었어요.");
        note("hard", "쉬는 시간에도 쉬지 못하고 아이들 다툼을 풀어야 했어요.");
        setHold(null);
        setPhase("order");
      } else draw((n) => n + 1);
    }, 100);
    return () => window.clearInterval(t);
  });

  useEffect(() => {
    const stop = () => setHold(null);
    const evs = ["pointerup", "pointercancel", "blur"];
    evs.forEach((e) => window.addEventListener(e, stop));
    return () => evs.forEach((e) => window.removeEventListener(e, stop));
  }, []);

  const right = picked.every((x, i) => x === c.order[i]);
  const check = () => {
    setChecked(true);
    change(right ? { perf: 4 } : { perf: -4, stress: 3 });
    if (right) note("good", "두 아이의 말을 모아 있었던 일을 순서대로 정리했어요.");
    else note("bad", "다툼이 일어난 순서를 잘못 이해했어요.");
  };
  const say = (i: number) => {
    setSaid(i);
    const ok = talks[i].ok;
    change(ok ? { perf: 5, hp: -2, stress: -3 } : { perf: -6, stress: 5 });
    note(ok ? "good" : "bad", ok ? "서로의 마음을 말하게 도와 아이들이 스스로 화해했어요." : "다툼을 서둘러 끝내 아이들 마음에 억울함이 남았어요.");
    setPhase("end");
  };

  const listenCard = (s: Side) => {
    const k = c[s];
    const n = Math.min(k.lines.length, Math.ceil((g.heard[s] / 100) * k.lines.length));
    const on = hold === s;
    const full = g.heard[s] >= 100;
    return (
      <button
        type="button"
        key={s}
        data-side={s}
        aria-label={`${k.name} 이야기 듣기. 누르고 있기`}
        onPointerDown={(e) => {
          e.preventDefault();
          setHold(s);
        }}
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (e.key !== " " && e.key !== "Enter") return;
          e.preventDefault();
          setHold(s);
        }}
        onKeyUp={() => setHold(null)}
        className={`flex touch-none select-none flex-col items-center rounded-3xl border-2 border-[#1B2559] p-3 text-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${burst === s ? "shake bg-[#FFE9E5]" : on ? "translate-y-0.5 bg-[#E3F7EC]" : "bg-white shadow-[4px_4px_0_#1B2559]"}`}
      >
        <Kid look={k.look} mood={g.anger[s] > 50 ? "angry" : g.anger[s] > 25 ? "sad" : "ok"} className="w-24" />
        <span className="text-lg font-bold">{k.name}</span>
        <span className="mt-1 w-full text-left text-sm font-semibold">화난 정도</span>
        <span className="block h-3 w-full overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
          <span className="block h-full" style={{ width: `${g.anger[s]}%`, background: g.anger[s] > 80 ? "#E0412E" : g.anger[s] > 45 ? "#E09B00" : "#1E8E55" }} />
        </span>
        <span className="mt-2 flex min-h-36 w-full flex-col gap-1.5 text-left text-sm leading-snug">
          {burst === s && <b className="text-[#C22F1E]">"왜 쟤 말만 들어요!"</b>}
          {k.lines.slice(0, n).map((l) => (
            <span key={l} className="slide-in rounded-xl bg-[#DCEBFF] px-2.5 py-1.5">{l}</span>
          ))}
        </span>
        <span className="font-semibold text-[#2560D8]">{full ? "다 들었어요" : on ? "듣는 중" : "꾹 눌러 듣기"}</span>
      </button>
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal={phase === "listen" ? "두 아이 말을 번갈아, 끝까지 들어요." : phase === "order" ? "있었던 일을 순서대로 눌러요." : "다툼을 잘 마무리해요."} />
      <p className="text-lg font-bold">{c.place}</p>

      {phase === "listen" && <div className="grid grid-cols-2 gap-3">{(["a", "b"] as Side[]).map(listenCard)}</div>}

      {phase === "order" && (
        <>
          <div className="grid gap-2">
            {(checked ? c.order : cards).map((t) => {
              const n = picked.indexOf(t);
              const ok = checked && c.order[n] === t;
              return (
                <button
                  key={t}
                  disabled={checked}
                  onClick={() => setPicked((p) => (p.includes(t) ? p.filter((x) => x !== t) : [...p, t]))}
                  className={`flex items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${checked ? (ok ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#E0412E] bg-[#FFE9E5]") : "border-[#1B2559] bg-white"}`}
                >
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full font-display ${n < 0 ? "border-2 border-dashed border-[#1B2559]/40" : "bg-[#3A7BFF] text-white"}`}>{n < 0 ? "" : n + 1}</span>
                  {t}
                </button>
              );
            })}
          </div>
          {!checked ? (
            <Btn tone="primary" className="self-end" disabled={picked.length < 4} onClick={check}>이 순서가 맞는지 확인하기</Btn>
          ) : (
            <>
              <Result tone={right ? "good" : "bad"} title={right ? "두 아이 모두 고개를 끄덕여요" : "\"그게 아니에요!\""}>{right ? "있었던 일이 한눈에 정리됐어요." : "위에서부터가 실제 순서예요."}</Result>
              <Btn tone="primary" className="self-end" onClick={() => setPhase("say")}>아이들에게 말하기</Btn>
            </>
          )}
        </>
      )}

      {phase === "say" && (
        <>
          <Panel>
            <div className="flex items-center justify-center gap-6">
              <Kid look={c.a.look} mood="sad" className="w-20" />
              <Kid look={c.b.look} mood="sad" className="w-20" />
            </div>
            <p className="mt-2 text-center font-semibold">뭐라고 말할까요?</p>
          </Panel>
          <div className="grid gap-3">
            {talks.map((t, i) => <Btn key={i} className="text-left" onClick={() => say(i)}>{t.label}</Btn>)}
          </div>
        </>
      )}

      {phase === "end" && said !== null && (
        <>
          <Result tone={talks[said].ok ? "good" : "bad"}>{talks[said].res}</Result>
          <Callout title="실제로는 이래요">교사는 한쪽 말만 듣고 판단하지 않아요. 단순한 다툼이 아니라 학교폭력이라는 걸 알게 되면 혼자 해결하지 않고, 법에 따라 교장 선생님에게 보고하고 보호자에게 알려요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>교실로 돌아가기</Btn>
        </>
      )}
    </div>
  );
}
