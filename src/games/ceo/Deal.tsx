import { useMemo, useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import { Guide, todayOf } from "./Parts";

const won = (n: number) => `${n.toLocaleString("ko-KR")}원`;
const TRIES = 5;
const FASTEST = 20;
/** 이 날짜보다 서두르면 하루마다 RUSH_COST씩 만드는 돈이 는다 */
const EASY = 40;
const RUSH_COST = 80;
/** perDay: 하루 빨라질 때마다 더 낼 수 있는 돈, late: 이보다 늦으면 값과 상관없이 거절 */
type Buyer = { name: string; intro: string; perDay: number; late: number };
const buyers: Buyer[] = [
  { name: "카페 달빛", intro: "새 가게 문을 곧 열어요. 빨리 받고 싶어요.", perDay: 150, late: 30 },
  { name: "숲속 캠핑장", intro: "봄 손님을 맞을 거예요. 날짜는 넉넉해요.", perDay: 20, late: 45 },
  { name: "한마음 체육대회", intro: "행사 날이 정해져 있어요. 늦으면 못 써요.", perDay: 60, late: 25 },
];

export default function Deal({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const who = useMemo(() => pick(buyers), []);
  const top = useMemo(() => day.cost + pick([4500, 5000, 5500, 6000]), [day]);
  const [price, setPrice] = useState(day.cost + 6500);
  const [days, setDays] = useState(30);
  const [n, setN] = useState(0);
  const [talk, setTalk] = useState({ text: who.intro, mood: 1 });
  const [log, setLog] = useState<{ price: number; days: number }[]>([]);
  const [end, setEnd] = useState<"yes" | "no" | null>(null);

  // 가장 빠른 날짜(20일)에 top까지 내고, 늦어질수록 낼 수 있는 값이 줄어든다
  const most = (d: number) => Math.floor((top - Math.max(0, d - FASTEST) * who.perDay) / 500) * 500;
  const costOf = (d: number) => day.cost + Math.max(0, EASY - d) * RUSH_COST;
  const cost = costOf(days);
  const gain = price - cost;
  const bestDay = [20, 25, 30, 35, 40, 45].filter((d) => d <= who.late).reduce((a, b) => (most(b) - costOf(b) > most(a) - costOf(a) ? b : a));
  const best = most(bestDay) - costOf(bestDay);
  const rush = days < FASTEST;

  const offer = () => {
    const over = price - most(days);
    const late = days > who.late;
    const turn = n + 1;
    setN(turn);
    setLog([...log, { price, days }]);
    if (over <= 0 && !late) {
      setEnd("yes");
      setTalk({ text: "좋아요. 이 조건으로 계약해요.", mood: 2 });
      const share = gain / best;
      change({ perf: gain <= 0 ? -9 : share >= 0.8 ? 14 : share >= 0.5 ? 7 : 2, stress: rush ? 9 : 3, hp: rush ? -9 : -4 });
      if (gain < 0) note("bad", "팔수록 손해 보는 계약을 했어요.");
      else if (gain === 0) note("bad", "이익이 없는 계약을 했어요.");
      else if (share >= 0.8) note("good", "서로 만족할 조건을 찾았어요.");
      if (rush) note("bad", "공장이 하기 힘든 날짜를 약속했어요.");
      note("hard", "상대 마음을 모른 채 값을 정해야 했어요.");
      return;
    }
    if (turn >= TRIES) {
      setEnd("no");
      setTalk({ text: "다른 회사를 알아볼게요.", mood: 0 });
      change({ perf: -7, stress: 9, hp: -4 });
      note("bad", "협상이 깨져 주문을 놓쳤어요.");
      note("hard", "오래 준비한 계약이 날아갔어요.");
      return;
    }
    const money = over > 2000 ? "값이 많이 부담돼요." : over > 500 ? "값을 조금 더 낮춰 주세요." : over > 0 ? "거의 다 왔어요. 값을 아주 조금만요." : "값은 괜찮아요.";
    const when = late ? (days - who.late > 8 ? "날짜가 너무 늦어요." : "며칠만 더 당겨 주세요.") : "날짜는 괜찮아요.";
    setTalk({ text: `${money} ${when}`, mood: over > 2000 || (late && days - who.late > 8) ? 0 : 1 });
  };

  const slider = "mt-2 h-11 w-full cursor-pointer accent-[#3A7BFF]";
  const resultTitle = end === "no" ? "계약하지 못했어요" : gain < 0 ? `한 개에 ${won(-gain)} 손해예요` : gain === 0 ? "팔아도 남는 게 없어요" : `한 개에 ${won(gain)} 남겼어요`;
  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="5번 안에 회사에도 남는 조건으로 계약해요." />
      <Panel className="flex items-center gap-4">
        <Face mood={talk.mood} />
        <div className="min-w-0 flex-1">
          <div className="flex justify-between gap-2 text-sm">
            <b>{who.name}</b>
            <span>제안 {TRIES - n}번 남음</span>
          </div>
          <p key={talk.text + n} role="status" className="result-in mt-1 text-lg font-semibold leading-snug">{talk.text}</p>
        </div>
      </Panel>
      {end === null ? (
        <>
          <Panel className="grid gap-4 sm:grid-cols-2 sm:gap-8">
            <label className="block">
              <span className="flex items-baseline justify-between">
                <b>컵 한 개 값</b>
                <span className="font-display text-2xl tabular-nums">{won(price)}</span>
              </span>
              <input type="range" data-in="price" aria-label="컵 한 개 값" min={day.cost - 1000} max={day.cost + 7500} step={500} value={price} onChange={(e) => setPrice(+e.target.value)} className={slider} />
              <span className={`text-sm font-semibold ${gain <= 0 ? "text-[#C22F1D]" : "text-[#14693E]"}`}>
                만드는 돈 {won(cost)} · {gain > 0 ? `${won(gain)} 남아요` : gain ? `${won(-gain)} 손해예요` : "남는 돈이 없어요"}
              </span>
            </label>
            <label className="block">
              <span className="flex items-baseline justify-between">
                <b>보내는 날</b>
                <span className="font-display text-2xl tabular-nums">{days}일 뒤</span>
              </span>
              <input type="range" data-in="days" aria-label="보내는 날" min={10} max={50} step={5} value={days} onChange={(e) => setDays(+e.target.value)} className={slider} />
              <span className={`text-sm font-semibold ${rush ? "text-[#C22F1D]" : "text-[#14693E]"}`}>{rush ? "직원들이 밤새 일해야 해요" : days < EASY ? `서둘러서 한 개에 ${won(cost - day.cost)} 더 들어요` : "서두르지 않아 돈이 더 안 들어요"}</span>
            </label>
          </Panel>
          {log.length > 0 && (
            <p className="text-sm">
              거절된 제안: {log.map((l) => `${won(l.price)}·${l.days}일`).join(", ")}
            </p>
          )}
          <Btn tone="primary" className="!py-4 text-lg" disabled={log.some((l) => l.price === price && l.days === days)} onClick={offer}>제안하기</Btn>
        </>
      ) : (
        <>
          <Result tone={end === "no" || gain <= 0 ? "bad" : gain / best >= 0.8 && !rush ? "good" : "info"} title={resultTitle}>
            {end === "yes" && gain / best >= 0.8 ? "상대가 낼 수 있던 값에 가까워요" : `${bestDay}일 뒤에 보내면 ${won(most(bestDay))}까지 낼 수 있었어요`}
          </Result>
          <Callout title="실제로는 이래요">상대에게 무엇이 급한지 알면 값과 날짜를 맞바꿀 수 있어요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>악수하고 나오기</Btn>
        </>
      )}
    </div>
  );
}

function Face({ mood }: { mood: number }) {
  return (
    <svg viewBox="0 0 80 84" className="w-24 shrink-0 sm:w-28" aria-hidden stroke="#1B2559" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 83 Q10 62 30 60 H50 Q70 62 72 83 Z" fill="#6E8B74" />
      <path d="M32 60 L40 72 L48 60" fill="#fff" />
      <path d="M20 30 Q20 58 40 58 Q60 58 60 30 Z" fill="#F6CDA8" />
      <path d="M17 34 Q14 8 40 8 Q66 8 63 34 Q58 22 46 21 Q30 26 22 22 Q19 27 17 34 Z" fill="#54382E" />
      <circle cx={32} cy={36} r={1.8} fill="#1B2559" />
      <circle cx={48} cy={36} r={1.8} fill="#1B2559" />
      <path d={mood === 0 ? "M27 29 l8 2.6 M53 29 l-8 2.6" : mood === 2 ? "M27 29 q4 -3 8 0 M45 29 q4 -3 8 0" : "M27 30 h8 M45 30 h8"} fill="none" />
      <path d={mood === 0 ? "M33 50 q7 -6 14 0" : mood === 2 ? "M31 45 q9 10 18 0 Z" : "M34 48 h12"} fill={mood === 2 ? "#fff" : "none"} />
    </svg>
  );
}
