import { useEffect, useMemo, useRef, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Countdown, SirenBar, TruckRun, useCountdown } from "./Fx";

const CALL_SEC = 10;

type Kind = "fire" | "rescue" | "ems";
const kinds: [Kind, string][] = [
  ["fire", "🔥 화재"],
  ["rescue", "🧗 구조"],
  ["ems", "🚑 구급"],
];
const kindName: Record<Kind, string> = { fire: "화재", rescue: "구조", ems: "구급" };

type Call = { who: string; text: string; kind: Kind; why: string };
const small: Call[] = [
  { who: "📞 아파트 관리실", text: "엘리베이터가 멈췄는데 안에 사람이 갇혔어요!", kind: "rescue", why: "갇힌 사람을 꺼내는 일은 구조 출동이에요." },
  { who: "📞 손녀", text: "할아버지가 갑자기 쓰러지셨는데 숨을 잘 못 쉬세요.", kind: "ems", why: "아픈 사람을 병원으로 옮기는 건 구급 출동이에요." },
  { who: "📞 공원 관리인", text: "놀이터에서 아이가 넘어져 팔이 많이 부었어요.", kind: "ems", why: "다친 사람을 살피고 병원에 데려가는 건 구급 출동이에요." },
  { who: "📞 산책하던 시민", text: "강아지가 좁은 하수구 틈에 빠져서 못 나와요.", kind: "rescue", why: "갇힌 생명을 꺼내는 일은 구조 출동이에요. 동물도 구해요." },
];
const bigFire: Call = { who: "📞 이웃 주민", text: "옆집 아파트 3층 주방에서 검은 연기가 나요! 탄 냄새도 심해요.", kind: "fire", why: "연기와 탄 냄새는 불이 났다는 신호예요. 오늘의 큰 출동!" };

type Gear = { id: string; emoji: string; name: string };
const gear: Gear[] = [
  { id: "suit", emoji: "🧥", name: "방화복" },
  { id: "scba", emoji: "🎒", name: "공기호흡기" },
  { id: "mask", emoji: "🤿", name: "면체(마스크)" },
  { id: "helmet", emoji: "⛑️", name: "헬멧" },
  { id: "gloves", emoji: "🧤", name: "장갑" },
];

export default function Dispatch({ change, note, done, mem }: StageProps) {
  const calls = useMemo(() => [...shuffle(small).slice(0, 3), bigFire], []);
  const [part, setPart] = useState<"calls" | "gear" | "end" | "ride">("calls");
  const [ci, setCi] = useState(0);
  const [answer, setAnswer] = useState<Kind | null>(null);
  const rightRef = useRef(0);

  const call = calls[ci];
  const [late, setLate] = useState(false);
  const choose = (k: Kind | null) => {
    setAnswer(k ?? call.kind);
    setLate(k === null);
    if (k === null) {
      change({ perf: -3, stress: 5 });
      note("bad", `'${call.text}' 신고를 제때 나누지 못했어요.`);
    } else if (k === call.kind) {
      rightRef.current++;
      change({ perf: 3 });
    } else {
      change({ perf: -3, stress: 3 });
      note("bad", `'${call.text}' 신고를 ${kindName[k]} 출동으로 잘못 나눴어요.`);
    }
    if (call === bigFire) mem.fireCause = "주방 기름 냄비";
  };
  const left = useCountdown(CALL_SEC, part === "calls" && answer === null, () => choose(null), ci);
  const nextCall = () => {
    setAnswer(null);
    setLate(false);
    if (ci + 1 >= calls.length) {
      if (rightRef.current === calls.length) note("good", "상황실 신고를 모두 알맞은 출동으로 나눴어요.");
      setPart("gear");
    } else setCi(ci + 1);
  };

  // 장비 착용
  const pile = useMemo(() => shuffle(gear), []);
  const [worn, setWorn] = useState<string[]>([]);
  const [start, setStart] = useState(0);
  const [now, setNow] = useState(0);
  const [penalty, setPenalty] = useState(0);
  const [shake, setShake] = useState<{ id: string; n: number } | null>(null);
  const [wrong, setWrong] = useState(0);
  const [final, setFinal] = useState(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    if (part !== "gear") return;
    const s = Date.now();
    setStart(s);
    setNow(s);
    const t = window.setInterval(() => setNow(Date.now()), 100);
    return () => window.clearInterval(t);
  }, [part]);

  const elapsed = part === "end" ? final : Math.max(0, (now - start) / 1000 + penalty);

  const wear = (g: Gear) => {
    if (part !== "gear" || worn.includes(g.id)) return;
    const need = gear[worn.length];
    if (g.id !== need.id) {
      setPenalty((p) => p + 2);
      setWrong((w) => w + 1);
      setShake({ id: g.id, n: Date.now() });
      return;
    }
    const nw = [...worn, g.id];
    setWorn(nw);
    if (nw.length === gear.length && !finishedRef.current) {
      finishedRef.current = true;
      const sec = (Date.now() - start) / 1000 + penalty;
      setFinal(sec);
      setPart("end");
      change({ hp: -3 });
      if (sec <= 15) {
        change({ perf: 6 });
        note("good", `장비를 ${sec.toFixed(1)}초 만에 순서대로 갖추고 빠르게 출동했어요.`);
      } else if (sec <= 25) {
        change({ perf: 3 });
      } else {
        change({ perf: -3, stress: 4 });
        note("bad", "장비를 갖추는 데 오래 걸려 출동이 늦어졌어요.");
      }
    }
  };

  if (part === "calls") {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-sm text-[#1B2559]/70">
          상황실 신고 {ci + 1} / {calls.length}
        </p>
        <p className="font-bold">📞 신고를 읽고 {CALL_SEC}초 안에 어떤 출동인지 골라요</p>
        <Panel className="bg-[#FFFDF2]">
          <SirenBar className="mb-3" />
          <p className="text-sm font-bold text-[#E0412E]">🚨 119 상황실</p>
          <p className="mt-1 text-sm text-[#1B2559]/70">{call.who}</p>
          <p className="mt-2 text-lg leading-relaxed font-semibold break-keep">"{call.text}"</p>
        </Panel>
        {answer === null ? (
          <>
            <Countdown left={left} total={CALL_SEC} />
            <div className="grid grid-cols-3 gap-2">
              {kinds.map(([k, l]) => (
                <Btn key={k} onClick={() => choose(k)} className="px-2 py-4 text-base">
                  {l}
                </Btn>
              ))}
            </div>
          </>
        ) : (
          <>
            <Result tone={answer === call.kind && !late ? "good" : "bad"} title={late ? `늦었어요! ${kindName[call.kind]} 출동이에요` : answer === call.kind ? `정답! ${kindName[call.kind]} 출동` : `틀렸어요. ${kindName[call.kind]} 출동이에요`} emoji={late ? "⏰" : undefined}>
              {call.why}
            </Result>
            <Btn tone="primary" onClick={nextCall} className="self-end">
              {ci + 1 >= calls.length ? "출동 준비하기" : "다음 신고"}
            </Btn>
          </>
        )}
      </div>
    );
  }

  if (part === "ride") {
    return <TruckRun title="출동! 아파트 3층 화재" text="사이렌을 울리며 달려요. 현장까지 5분!" onDone={done} />;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="ff-flash rounded-2xl border-2 border-[#1B2559] px-4 py-2 text-center font-display text-xl text-white shadow-[4px_4px_0_#1B2559]">
        🔔 화재 출동! 화재 출동!
      </div>
      <Panel>
        <div className="flex items-center justify-between gap-3">
          <p className="font-bold">1번부터 순서대로 눌러요</p>
          <p className={`text-2xl font-bold tabular-nums ${elapsed > 15 ? "text-[#E0412E]" : ""}`}>{elapsed.toFixed(1)}초</p>
        </div>
        <p className="mt-1 text-sm text-[#1B2559]/70 break-keep">옷 → 공기통 → 얼굴 → 머리 → 손. 틀리면 +2초.</p>
        <div className="mt-4 flex items-center gap-4">
          <span className="text-6xl" aria-hidden>🧑‍🚒</span>
          <ol className="grid flex-1 gap-1">
            {gear.map((g, k) => {
              const on = worn.includes(g.id);
              return (
                <li key={g.id} className={`flex items-center gap-2 rounded-xl border-2 px-2 py-1 text-sm ${on ? "border-[#1E8E55] bg-[#E3F7EC] font-semibold" : "border-dashed border-[#1B2559]/30 text-[#1B2559]/50"}`}>
                  <span className="w-4 tabular-nums">{k + 1}</span>
                  <span aria-hidden>{on ? g.emoji : "▫️"}</span>
                  <span>{on ? g.name : `${["옷", "공기통", "얼굴", "머리", "손"][k]} · 비어 있어요`}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </Panel>

      {part === "gear" ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {pile.map((g) => {
            const on = worn.includes(g.id);
            return (
              <Btn
                key={shake?.id === g.id ? `${g.id}-${shake.n}` : g.id}
                onClick={() => wear(g)}
                disabled={on}
                className={`flex flex-col items-center gap-1 py-4 ${shake?.id === g.id ? "shake border-[#E0412E]" : ""}`}
              >
                <span className="text-4xl" aria-hidden>{g.emoji}</span>
                <span>{g.name}</span>
              </Btn>
            );
          })}
        </div>
      ) : (
        <>
          <Result tone={final <= 15 ? "good" : final <= 25 ? "info" : "bad"} title={final <= 15 ? "번개처럼 빨라요!" : final <= 25 ? "출동 준비 끝" : "출동이 늦었어요"} emoji="🚒">
            {final.toFixed(1)}초 걸렸어요.{wrong > 0 && ` 순서를 ${wrong}번 헷갈렸어요.`}
          </Result>
          <Btn tone="primary" onClick={() => setPart("ride")} className="self-end">
            🚒 소방차 타기
          </Btn>
        </>
      )}
    </div>
  );
}
