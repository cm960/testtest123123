import { useEffect, useMemo, useRef, useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide } from "./Guide";
import { Kid, type Mood } from "./Kid";
import { todayOf } from "./data";

type Sign = { mood: Mood | "absent"; see: string; good: string; bad: string; after: string; oops: string; short: string };
const signs: Sign[] = [
  { mood: "fever", short: "열이 나는 아이", see: "얼굴이 빨갛고 이마가 뜨거워요.", good: "보건실에 데려가고 보호자에게 연락하기", bad: "\"조금만 참아 볼까?\" 하고 수업하기", after: "열이 38도가 넘었어요. 보호자가 데리러 왔어요.", oops: "2교시에 아이가 책상에 엎드려 버렸어요." },
  { mood: "cry", short: "울고 온 아이", see: "눈이 붓고 눈물 자국이 있어요.", good: "조용히 따로 불러 이야기 들어 주기", bad: "\"왜 울었어?\" 하고 모두 앞에서 묻기", after: "아침에 강아지가 아팠대요. 말하고 나니 조금 편해졌대요.", oops: "모두가 쳐다보자 아이가 더 크게 울었어요." },
  { mood: "sleepy", short: "꾸벅꾸벅 조는 아이", see: "앉자마자 고개가 꾸벅꾸벅 떨어져요.", good: "쉬는 시간에 요즘 잠은 잘 자는지 물어보기", bad: "큰 소리로 이름을 불러 혼내기", after: "요즘 밤에 잠을 잘 못 잔대요. 보호자와 이야기해 보기로 했어요.", oops: "깨긴 했지만, 왜 피곤한지는 알 수 없게 됐어요." },
  { mood: "hurt", short: "팔을 다친 아이", see: "팔에 긁힌 상처가 있는데 말이 없어요.", good: "보건실에서 치료받게 하고, 어쩌다 다쳤는지 묻기", bad: "작은 상처니까 그냥 넘어가기", after: "등굣길에 넘어졌대요. 소독하고 밴드를 붙였어요.", oops: "점심때 상처가 부어서 뒤늦게 보건실에 갔어요." },
  { mood: "sad", short: "고개 숙인 아이", see: "평소엔 수다쟁이인데 말없이 고개를 숙이고 있어요.", good: "옆에 앉아 조용히 말 걸기", bad: "\"표정이 왜 그래, 웃어!\" 하고 지나가기", after: "친한 친구와 다퉜대요. 이따가 같이 이야기하기로 했어요.", oops: "아이가 억지로 웃고는 더 고개를 숙였어요." },
];
const absent: Sign = { mood: "absent", short: "아직 안 온 아이", see: "빈자리예요. 연락도 없이 아직 안 왔어요.", good: "바로 보호자에게 전화해 확인하기", bad: "\"늦잠 잤나 보다\" 하고 수업 시작하기", after: "버스를 놓쳐 걸어오는 중이래요. 안전한 걸 확인했어요.", oops: "1교시가 끝나도록 아이가 어디 있는지 아무도 몰랐어요." };

const LOOKS = 6;
const SECONDS = 25;

export default function Morning({ change, note, done, mem }: StageProps) {
  const seats = useMemo(() => {
    const special = [...shuffle(signs).slice(0, 3), absent];
    const rest = Array.from({ length: 8 }, () => null);
    return shuffle<Sign | null>([...special, ...rest]).map((sign, i) => ({ sign, look: i * 5 + (i >> 1), calm: pick<Mood>(["ok", "smile"]) }));
  }, []);
  const [seen, setSeen] = useState<number[]>([]);
  const [left, setLeft] = useState(SECONDS);
  const [phase, setPhase] = useState<"look" | "act" | "end">("look");
  const [q, setQ] = useState(0);
  const [ans, setAns] = useState<boolean | null>(null);
  const [goodN, setGoodN] = useState(0);
  const closed = useRef(false);

  const found = seen.map((i) => seats[i].sign).filter((s): s is Sign => !!s);
  const missed = seats.map((s) => s.sign).filter((s): s is Sign => !!s && !found.includes(s));

  const close = () => {
    if (closed.current) return;
    closed.current = true;
    change({ hp: -3, perf: missed.length ? -2 * missed.length : 4, stress: missed.length ? 3 : 0 });
    missed.forEach((m) => note("bad", `아침에 ${m.short}를 알아채지 못했어요.`));
    if (!missed.length) note("good", "아침에 도움이 필요한 아이를 모두 알아챘어요.");
    note("hard", "짧은 아침 시간에 반 아이 모두의 상태를 살펴야 했어요.");
    setPhase(found.length ? "act" : "end");
  };

  useEffect(() => {
    if (phase !== "look") return;
    if (left <= 0 || found.length === 4 || seen.length >= LOOKS) {
      const t = window.setTimeout(close, left <= 0 ? 0 : 1300);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setLeft((n) => n - 1), 1000);
    return () => window.clearTimeout(t);
  });

  const look = (i: number) => {
    if (seen.includes(i) || seen.length >= LOOKS || left <= 0) return;
    setSeen([...seen, i]);
  };

  const order = useMemo(() => signs.concat(absent).map(() => Math.random() < 0.5), []);
  const cur = found[q];
  const act = (good: boolean) => {
    setAns(good);
    change(good ? { perf: 4, hp: -1 } : { perf: -6, stress: 4 });
    if (good) setGoodN((n) => n + 1);
    else note("bad", `${cur.short}에게: ${cur.oops}`);
  };
  const next = () => {
    setAns(null);
    if (q + 1 >= found.length) {
      if (goodN === found.length) note("good", "아이마다 필요한 도움을 골라 조용히 챙겼어요.");
      setPhase("end");
    } else setQ(q + 1);
  };

  const last = seen.length ? seats[seen[seen.length - 1]] : null;

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="평소와 다른 자리 4곳을 찾아 눌러요." />
      {phase === "look" && (
        <>
          <div className="flex items-center justify-between font-semibold">
            <span>살펴볼 수 있는 자리 {LOOKS - seen.length}곳</span>
            <span className={`font-display text-2xl tabular-nums ${left <= 8 ? "text-[#E0412E]" : ""}`}>{left}초</span>
          </div>
          <div className="rounded-3xl border-2 border-[#1B2559] bg-[#F6E7CF] p-3 shadow-[4px_4px_0_#1B2559] sm:p-4">
            <div className="mx-auto mb-3 w-2/3 rounded-lg border-2 border-[#1B2559] bg-[#2F6B55] py-1.5 text-center text-sm font-semibold text-white">4학년 2반</div>
            <div className="grid grid-cols-4 gap-2 sm:gap-3">
              {seats.map((s, i) => {
                const on = seen.includes(i);
                return (
                  <button
                    key={i}
                    onClick={() => look(i)}
                    aria-pressed={on}
                    aria-label={`${i + 1}번 자리${on ? `, ${s.sign?.see ?? "평소와 같아요"}` : ""}`}
                    className={`relative flex h-24 flex-col items-center justify-end overflow-hidden rounded-xl border-2 focus-visible:outline-3 focus-visible:outline-[#3A7BFF] sm:h-28 ${on ? (s.sign ? "border-[#1E8E55] bg-[#CDEFDC]" : "border-[#1B2559]/30 bg-white/50") : "border-transparent hover:bg-white/50"}`}
                  >
                    {s.sign?.mood === "absent" ? (
                      <svg viewBox="0 0 80 84" className="h-[4.5rem] sm:h-[5.5rem]" aria-hidden>
                        <rect x="20" y="30" width="40" height="34" rx="6" fill="#D9A866" stroke="#1B2559" strokeWidth="2.5" />
                        <path d="M26 64 v20 M54 64 v20" stroke="#1B2559" strokeWidth="3" />
                      </svg>
                    ) : (
                      <Kid look={s.look} mood={(s.sign?.mood as Mood) ?? s.calm} className="h-[4.5rem] sm:h-[5.5rem]" />
                    )}
                    <span className="h-4 w-full rounded-t-md border-t-2 border-[#1B2559] bg-[#E3B778]" />
                  </button>
                );
              })}
            </div>
          </div>
          <p className="min-h-7 font-semibold" role="status">
            {last ? (last.sign?.see ?? "평소처럼 씩씩하게 인사해요.") : todayOf(mem).line}
          </p>
        </>
      )}

      {phase === "act" && cur && (
        <>
          <Panel className="slide-in" key={q}>
            <div className="flex items-center gap-4">
              {cur.mood === "absent" ? <span className="text-5xl" aria-hidden>🪑</span> : <Kid look={seats.find((s) => s.sign === cur)!.look} mood={cur.mood} className="w-20 shrink-0" />}
              <div>
                <p className="text-sm text-[#1B2559]/70">{q + 1} / {found.length}</p>
                <h3 className="text-xl font-bold">{cur.short}</h3>
                <p>{cur.see}</p>
              </div>
            </div>
          </Panel>
          {ans === null ? (
            <div className="grid gap-3">
              {(order[q] ? [true, false] : [false, true]).map((g) => (
                <Btn key={String(g)} className="text-left" onClick={() => act(g)}>
                  {g ? cur.good : cur.bad}
                </Btn>
              ))}
            </div>
          ) : (
            <>
              <Result tone={ans ? "good" : "bad"}>{ans ? cur.after : cur.oops}</Result>
              <Btn tone="primary" className="self-end" onClick={next}>
                {q + 1 >= found.length ? "아침 맞이 마치기" : "다음 아이"}
              </Btn>
            </>
          )}
        </>
      )}

      {phase === "end" && (
        <>
          <Result tone={!missed.length ? "good" : missed.length > 2 ? "bad" : "info"} title={`${found.length}곳을 알아챘어요`}>
            {missed.length ? `놓친 자리: ${missed.map((m) => m.short).join(", ")}` : "도움이 필요한 아이를 한 명도 놓치지 않았어요."}
          </Result>
          <Callout title="실제로는 이래요">담임교사는 매일 출석을 확인하고 아이들의 생활을 살펴요. 표정이나 행동이 평소와 다른 걸 일찍 알아채면 더 빨리 도울 수 있어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>
            1교시 준비하기
          </Btn>
        </>
      )}
    </div>
  );
}
