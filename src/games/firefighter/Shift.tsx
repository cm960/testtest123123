import { useEffect, useState } from "react";
import type { EventCard, StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Countdown, SirenBar, useCountdown } from "./Fx";

const DECIDE_SEC = 10;

type ShiftCard = EventCard & { at: string; restEmoji: string; rest: string; bell: boolean };

const cards: ShiftCard[] = [
  {
    at: "13:40",
    restEmoji: "🍚",
    rest: "늦은 점심. 드디어 숟가락을 들었어요…",
    bell: true,
    emoji: "🚗",
    title: "도로 교통사고",
    text: "근처 사거리에서 차 두 대가 부딪혔대요. 다친 사람이 있어요.",
    options: [
      { label: "숟가락을 내려놓고 바로 출동한다", d: { hp: -8, perf: 8 }, kind: "good", result: "몇 분 만에 도착해 다친 사람을 도왔어요.", log: "밥을 먹다가도 출동 벨이 울리자 바로 출동했어요." },
      { label: "남은 밥을 다 먹고 간다", d: { hp: 3, perf: -12, stress: 8 }, kind: "bad", result: "출동이 늦어져 다친 사람이 더 오래 기다렸어요.", log: "밥을 다 먹느라 출동이 늦어졌어요." },
    ],
    real: "소방관은 벨이 울리면 하던 일을 멈추고 바로 출동해요. 그래서 끼니를 거르는 날이 잦아요.",
    hard: "출동 때문에 점심을 제대로 먹지 못했어요.",
  },
  {
    at: "19:10",
    restEmoji: "🧽",
    rest: "저녁 뒤 호스를 말리고 소방차를 닦아요.",
    bell: true,
    emoji: "🚪",
    title: "집 안에 아기가 혼자",
    text: "현관문이 잠겼는데 안에 두 살 아기가 혼자 있대요. 엄마가 울면서 신고했어요.",
    options: [
      { label: "구조 장비로 바로 문을 연다", d: { hp: -5, perf: 10 }, kind: "good", result: "문을 열고 들어가니 아기는 무사했어요. 엄마가 몇 번이나 고맙다고 했어요.", log: "집 안에 갇힌 아기를 위해 바로 문을 열었어요." },
      { label: "열쇠 수리공을 부르라고 안내한다", d: { perf: -10, stress: 6 }, kind: "bad", result: "기다리는 동안 안에서 아기 울음소리가 커졌어요. 위험한 상황이었어요.", log: "아기가 갇힌 상황에서 문 열기를 미뤘어요." },
    ],
    real: "사람이 다칠 수 있는 상황이면 소방관이 문을 열어요. 단순히 열쇠를 두고 나온 경우에는 열쇠 업체를 안내하기도 해요.",
    hard: "저녁에도 장비 정리를 하다 말고 출동해야 했어요.",
  },
  {
    at: "03:00",
    restEmoji: "🛏️",
    rest: "대기실 침대에 누웠어요. 눈이 감기려는데…",
    bell: true,
    emoji: "🚑",
    title: "새벽 3시의 구급 신고",
    text: "구급 신고를 받고 갔더니 아픈 곳은 없대요. \"귀찮아서 그러는데 병원 앞까지만 태워 주세요.\"",
    options: [
      { label: "몸 상태를 확인하고, 응급이 아니라고 정중히 설명한다", d: { perf: 8, stress: 6 }, kind: "good", result: "괜찮은 걸 확인하고 돌아와, 곧 들어온 진짜 위급한 신고에 바로 갈 수 있었어요.", log: "비응급 신고에도 상태를 확인한 뒤 정중하게 설명했어요." },
      { label: "실랑이하기 싫어서 그냥 태워 준다", d: { perf: -8, stress: 4 }, kind: "bad", result: "그사이 생긴 진짜 위급한 환자에게 구급차가 늦게 도착했어요.", log: "비응급 신고에 구급차를 써서 위급한 사람에게 가는 시간이 늦어졌어요." },
      { label: "\"이런 걸로 부르면 어떡해요!\" 하고 화를 낸다", d: { perf: -10, stress: 10 }, kind: "bad", result: "말다툼만 길어지고 몸 상태 확인은 놓쳤어요.", log: "비응급 신고에 화부터 내서 상태 확인을 놓쳤어요." },
    ],
    real: "구급차는 정말 위급한 사람을 위한 거예요. 그래도 소방관은 혹시 모를 위험이 없는지 먼저 확인해요.",
    hard: "한밤중에 응급이 아닌 신고에도 출동해야 했어요.",
  },
  {
    at: "05:30",
    restEmoji: "🌙",
    rest: "다시 누웠지만 잠이 오지 않아요.",
    bell: false,
    emoji: "🫧",
    title: "마음이 무거운 밤",
    text: "낮에 다녀온 불난 집이 자꾸 떠올라요. 무서웠던 순간이 생각나 가슴이 답답해요.",
    options: [
      { label: "아침에 동료와 상담 선생님께 마음을 이야기한다", d: { stress: -15 }, kind: "good", result: "\"나도 그랬어\"라는 동료 말에 마음이 가벼워졌어요.", log: "힘든 현장 뒤에 동료·상담 선생님과 마음을 나눴어요." },
      { label: "소방관이니까 혼자 꾹 참는다", d: { stress: 15 }, kind: "bad", result: "아침까지 뒤척였어요. 참는다고 괜찮아지지 않아요.", log: "힘든 마음을 혼자 꾹 참았어요." },
    ],
    real: "소방관은 힘든 현장을 자주 겪어 마음이 지치기 쉬워요. 그래서 상담 등으로 마음 건강을 챙기는 것도 중요한 일이에요.",
    hard: "힘든 현장을 다녀와 마음이 무거웠어요.",
  },
];

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};
const fmt = (min: number) => {
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};
const REST_MS = 2600;

type Phase = "rest" | "alarm" | "result";

/** 소방관의 오후와 밤: 쉬려고 하면 벨이 울린다. */
export default function Shift({ change, note, done }: StageProps) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>("rest");
  const [chosen, setChosen] = useState<number | null>(null);
  const [late, setLate] = useState(false);
  const [clock, setClock] = useState(toMin("13:00"));
  const [log, setLog] = useState<string[]>([]);
  const card = cards[i];

  // 쉬는 동안 시계가 빨리 돈다. 도착하면 벨!
  useEffect(() => {
    if (phase !== "rest") return;
    const from = i === 0 ? toMin("13:00") : toMin(cards[i - 1].at) + 20;
    let to = toMin(card.at);
    if (to < from) to += 1440;
    const start = Date.now();
    const t = window.setInterval(() => {
      const k = Math.min(1, (Date.now() - start) / REST_MS);
      setClock(Math.round(from + (to - from) * k));
      if (k >= 1) {
        window.clearInterval(t);
        setPhase("alarm");
      }
    }, 60);
    return () => window.clearInterval(t);
  }, [phase, i, card.at]);

  const choose = (k: number | null) => {
    if (phase !== "alarm" || chosen !== null) return;
    note("hard", card.hard);
    if (k === null) {
      setLate(true);
      setChosen(-1);
      change({ perf: -6, stress: 8 });
      note("bad", `${card.title} 신고에 망설이다 출동이 늦어졌어요.`);
    } else {
      const o = card.options[k];
      setChosen(k);
      change(o.d);
      if (o.kind !== "ok") note(o.kind, o.log ?? o.result);
    }
    setLog((l) => [...l, card.emoji]);
    setPhase("result");
  };

  const left = useCountdown(DECIDE_SEC, phase === "alarm" && card.bell, () => choose(null), i);

  const next = () => {
    setChosen(null);
    setLate(false);
    if (i + 1 >= cards.length) done();
    else {
      setI(i + 1);
      setPhase("rest");
    }
  };

  const o = chosen === null || chosen < 0 ? null : card.options[chosen];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <span className="font-display text-3xl tabular-nums">{fmt(clock)}</span>
        <div className="flex items-center gap-1 text-sm text-[#1B2559]/70">
          출동 기록
          {cards.map((_, k) => (
            <span key={k} className={`grid size-7 place-items-center rounded-full border-2 border-[#1B2559] ${k < log.length ? "bg-white" : "border-dashed opacity-40"}`} aria-hidden>
              {k < log.length ? log[k] : ""}
            </span>
          ))}
        </div>
      </div>

      {phase === "rest" && (
        <Panel key={`rest-${i}`} className="slide-in bg-[#F3F0E8]">
          <div className="flex items-center gap-4">
            <span className="bounce text-6xl" aria-hidden>{card.restEmoji}</span>
            <div>
              <p className="text-sm font-bold text-[#1B2559]/60">잠깐 쉬는 중</p>
              <p className="mt-1 text-lg leading-relaxed font-semibold break-keep">{card.rest}</p>
            </div>
          </div>
        </Panel>
      )}

      {phase !== "rest" && (
        <>
          {card.bell ? (
            <div key={`bell-${i}`} className={phase === "alarm" ? "ff-quake" : ""}>
              <div className={`${phase === "alarm" ? "ff-flash" : ""} rounded-2xl border-2 border-[#1B2559] bg-[#E0412E] px-4 py-3 text-center font-display text-2xl text-white shadow-[4px_4px_0_#1B2559]`}>
                🔔 출동! {card.title}
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-[#1B2559] bg-[#1B2559] px-4 py-3 text-center font-display text-2xl text-white shadow-[4px_4px_0_#1B2559]">
              💭 {card.title}
            </div>
          )}
          <Panel className="slide-in">
            {card.bell && <SirenBar className="mb-3" />}
            <div className="flex gap-4">
              <span className="text-5xl" aria-hidden>{card.emoji}</span>
              <p className="leading-relaxed break-keep">{card.text}</p>
            </div>
            {phase === "alarm" && card.bell && (
              <div className="mt-3">
                <Countdown left={left} total={DECIDE_SEC} label="빨리 정해요" />
              </div>
            )}
          </Panel>
          <div className="grid gap-3">
            {card.options.map((op, k) => {
              const picked = chosen === k;
              const dim = chosen !== null && !picked;
              return (
                <Btn key={k} tone={picked ? "on" : "plain"} disabled={chosen !== null} onClick={() => choose(k)} className={`text-left ${dim ? "opacity-40" : ""} ${picked ? "!opacity-100" : ""}`}>
                  {op.label}
                </Btn>
              );
            })}
          </div>
        </>
      )}

      {phase === "result" && (
        <>
          {late ? (
            <Result tone="bad" title="망설이는 사이 시간이 흘렀어요" emoji="⏰">
              출동이 늦어졌어요. 현장에서는 몇 초가 사람을 살려요.
            </Result>
          ) : (
            o && <Result tone={o.kind === "good" ? "good" : o.kind === "bad" ? "bad" : "info"}>{o.result}</Result>
          )}
          <Callout title="실제로는 이래요">{card.real}</Callout>
          <Btn tone="primary" onClick={next} className="self-end">
            {i + 1 >= cards.length ? "아침 맞이하기" : "다시 쉬러 가기"}
          </Btn>
        </>
      )}
    </div>
  );
}
