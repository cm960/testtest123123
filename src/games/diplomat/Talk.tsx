import { useMemo, useState } from "react";
import { josa, shuffle, type StageProps } from "../types";
import { Btn, Callout, Result } from "../ui";
import { Board, Face, Guide, someone, todayOf } from "./Parts";

/** at: 우리가 바라는 것, 가운데, 상대가 바라는 것 */
type Topic = { name: string; at: [string, string, string] };
const topics: Topic[] = [
  { name: "오가는 비행기", at: ["날마다", "주 3번", "주 1번"] },
  { name: "비자 없는 여행", at: ["90일", "30일", "안 돼요"] },
  { name: "한국 딸기 세금", at: ["없애기", "절반", "그대로"] },
  { name: "초대할 유학생", at: ["50명", "100명", "200명"] },
  { name: "태양광 기술", at: ["조금 알려 주기", "절반", "모두 알려 주기"] },
  { name: "상대 나라 커피 사기", at: ["조금", "보통", "많이"] },
  { name: "한국어 교실", at: ["10곳", "5곳", "1곳"] },
  { name: "우리 고깃배", at: ["30척", "20척", "10척"] },
];
/** [우리에게 중요한 정도, 상대에게 중요한 정도] */
const weights: [number, number][][] = [
  [[3, 1], [3, 1], [2, 2], [2, 2], [1, 3], [1, 3]],
  [[3, 1], [3, 2], [2, 1], [2, 3], [1, 2], [1, 3]],
];
const NEED = 14;
const TALKS = 4;
const ASKS = 3;

function Stars({ n, color }: { n: number | null; color: string }) {
  return (
    <span aria-label={n === null ? "아직 몰라요" : `중요한 정도 3 가운데 ${n}`} className="whitespace-nowrap font-bold tracking-tight" style={{ color }}>
      {n === null ? "?" : "★".repeat(n)}
      <span className="opacity-25">{n === null ? "" : "★".repeat(3 - n)}</span>
    </span>
  );
}

export default function Talk({ change, note, done, mem }: StageProps) {
  const day = todayOf(mem);
  const rows = useMemo(() => {
    const w = shuffle(weights[Math.random() < 0.5 ? 0 : 1]);
    return shuffle(topics).slice(0, 6).map((t, i) => ({ ...t, us: w[i][0], them: w[i][1] }));
  }, []);
  const look = useMemo(() => ({ ...someone(), top: "#5A6486" }), []);
  const [phase, setPhase] = useState<"ready" | "run" | "end">("ready");
  const [at, setAt] = useState<number[]>(() => rows.map(() => 1));
  const [known, setKnown] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);
  const [used, setUsed] = useState(0);
  const [say, setSay] = useState("서로 바라는 것이 다르군요. 먼저 제안해 보시죠.");
  const [mad, setMad] = useState(false);
  const [deal, setDeal] = useState(false);
  const us = rows.reduce((s, r, i) => s + r.us * (2 - at[i]), 0);
  const them = rows.reduce((s, r, i) => s + r.them * at[i], 0);

  const finish = (ok: boolean) => {
    setDeal(ok);
    setPhase("end");
    const good = ok && us >= NEED;
    change({ perf: !ok ? -9 : good ? 12 : us >= 11 ? 4 : -4, hp: -5 - Math.round(day.hp / 2), stress: good ? 4 : ok ? 6 : 10 });
    if (good) note("good", "두 나라 모두 만족한 약속을 맺었어요.");
    else if (ok) note(us >= 11 ? "good" : "bad", us >= 11 ? "아쉽지만 약속을 맺었어요." : "너무 많이 내주고 약속했어요.");
    else note("bad", "약속을 맺지 못하고 헤어졌어요.");
    note("hard", "바라는 것을 모두 얻을 수는 없었어요.");
  };
  const offer = () => {
    if (them >= NEED) return finish(true);
    const n = used + 1;
    setUsed(n);
    if (n >= TALKS) return finish(false);
    const want = rows.map((r, i) => ({ name: r.name, gap: r.them * (2 - at[i]) })).sort((a, b) => b.gap - a.gap)[0];
    setMad(them < 11);
    setSay(`${them < 11 ? "받아들일 수 없어요." : "조금 모자라요."} ‘${want.name}’에서 더 양보해 주세요.`);
  };
  const ask = (i: number) => {
    setKnown([...known, i]);
    setAsking(false);
    setMad(false);
    setSay(rows[i].them === 3 ? `${josa(rows[i].name, "은", "는")} 우리에게 아주 중요해요.` : rows[i].them === 2 ? `${josa(rows[i].name, "은", "는")} 조금 중요해요.` : `${josa(rows[i].name, "은", "는")} 양보할 수 있어요.`);
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="우리에게 중요한 것을 얻고, 덜 중요한 것은 내줘요." />
      {phase === "ready" && <Btn tone="primary" className="self-end" onClick={() => setPhase("run")}>회담장에 앉기</Btn>}
      {phase === "run" && (
        <Board>
          <div className="grid grid-cols-[auto_1fr] items-center gap-3 rounded-3xl border-2 border-[#1B2559] bg-[#F5E6FA] px-3 pt-2">
            <Face look={look} mood={mad ? "mad" : used ? "sad" : "calm"} className="h-20" />
            <p role="status" className="mb-2 rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2 font-semibold leading-snug">{say}</p>
          </div>
          <div className="overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-white" data-talk={JSON.stringify({ us, them })}>
            <p className="flex justify-between border-b-2 border-[#1B2559] bg-[#F5E6FA] px-3 py-1 text-sm font-bold">
              <span className="text-[#1F5BD8]">◀ 우리 뜻대로</span>
              <span>★ 중요한 정도</span>
              <span className="text-[#A3307A]">상대 뜻대로 ▶</span>
            </p>
            {rows.map((r, i) => (
              <div key={r.name} data-row={`${r.us}-${r.them}`} className={`border-b-2 border-[#1B2559]/15 px-3 py-1.5 last:border-0 ${asking && !known.includes(i) ? "bg-[#FFF6D6]" : ""}`}>
                <div className="flex min-h-7 items-center justify-between gap-2">
                  <Stars n={r.us} color="#1F5BD8" />
                  <b className="truncate">{r.name}</b>
                  {asking && !known.includes(i) ? (
                    <button type="button" onClick={() => ask(i)} className="rounded-full border-2 border-[#1B2559] bg-[#FFC93C] px-3 text-sm font-bold" aria-label={`${r.name} 물어보기`}>묻기</button>
                  ) : (
                    <Stars n={known.includes(i) ? r.them : null} color="#A3307A" />
                  )}
                </div>
                <div role="group" aria-label={r.name} className="mt-1 grid grid-cols-3 overflow-hidden rounded-xl border-2 border-[#1B2559]">
                  {r.at.map((t, k) => (
                    <button
                      key={t}
                      type="button"
                      data-pick={k}
                      aria-pressed={at[i] === k}
                      onClick={() => setAt(at.map((v, j) => (j === i ? k : v)))}
                      className={`min-h-9 px-1 text-sm font-semibold [&:not(:first-child)]:border-l-2 border-[#1B2559] focus-visible:outline-3 focus-visible:-outline-offset-3 focus-visible:outline-[#FFC93C] ${at[i] === k ? ["bg-[#3A7BFF] text-white", "bg-[#1B2559] text-white", "bg-[#D79BEA]"][k] : "bg-white"}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="sticky bottom-0 grid gap-2 bg-[#DCEBFD] py-2">
          <div className="flex items-center gap-2 text-sm font-semibold">
            우리 만족
            <span className="relative h-4 flex-1 overflow-hidden rounded-full border-2 border-[#1B2559] bg-white">
              <span className={`block h-full ${us >= NEED ? "bg-[#1E8E55]" : "bg-[#3A7BFF]"}`} style={{ width: `${(us / 24) * 100}%` }} />
              <span className="absolute inset-y-0 w-0.5 bg-[#1B2559]" style={{ left: `${(NEED / 24) * 100}%` }} />
            </span>
            {us >= NEED ? "충분해요" : "모자라요"}
          </div>
          <div className="grid grid-cols-[1fr_1.3fr] gap-3">
            <Btn data-act="ask" tone={asking ? "on" : "plain"} className="!px-2" disabled={known.length >= ASKS} onClick={() => setAsking(!asking)}>속마음 묻기 {ASKS - known.length}</Btn>
            <Btn data-act="offer" tone="primary" className="!px-2" onClick={offer}>제안하기 {TALKS - used}</Btn>
          </div>
          </div>
        </Board>
      )}
      {phase === "end" && (
        <>
          <Result tone={deal && us >= NEED ? "good" : deal && us >= 11 ? "info" : "bad"} title={!deal ? "약속을 맺지 못했어요" : us >= NEED ? "두 나라가 악수했어요" : us >= 11 ? "약속은 맺었어요" : "너무 많이 내줬어요"}>
            {!deal ? "다음 회담까지 몇 달을 기다려야 해요" : us >= NEED ? "서로 덜 중요한 것을 내줬어요" : "우리에게 중요한 것을 놓쳤어요"}
          </Result>
          <Callout title="실제로는 이래요">협상은 한 번에 끝나는 일이 드물어 여러 번 만나 조금씩 맞춰 가요.</Callout>
          <Btn tone="primary" className="self-end" onClick={done}>회담장 나가기</Btn>
        </>
      )}
    </div>
  );
}
