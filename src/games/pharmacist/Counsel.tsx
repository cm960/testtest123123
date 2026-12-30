import { useMemo, useState } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { talks } from "./data";
import { Guide, Who } from "./Parts";

/** 손님이 이해한 대로 다시 말하면, 잘못 이해한 말을 찾아 바로잡는다 */
export default function Counsel({ change, note, done, mem }: StageProps) {
  const list = useMemo(() => shuffle(talks).slice(0, 3).map((t) => ({ ...t, says: shuffle(t.says) })), []);
  const [i, setI] = useState(0);
  const [sel, setSel] = useState<number[]>([]);
  const [shown, setShown] = useState(false);
  const t = list[i];
  const missed = t.says.filter((s, k) => s.fix && !sel.includes(k)).length;
  const extra = sel.filter((k) => !t.says[k].fix).length;
  const good = !missed && !extra;

  const check = () => {
    setShown(true);
    change(good ? { perf: 5, hp: -2, stress: 1 } : { perf: -3 * missed - extra, hp: -2, stress: 4 });
    if (good) note("good", `${t.med} 먹는 법을 바로잡았어요.`);
    else note("bad", missed ? `${t.med} 오해를 놓쳤어요.` : "맞게 이해한 말을 고치려 했어요.");
  };
  const next = () => {
    if (i + 1 >= list.length) {
      note("hard", "설명해도 다르게 이해한 손님이 많았어요.");
      return done();
    }
    setI(i + 1);
    setSel([]);
    setShown(false);
  };

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="손님이 잘못 이해한 말을 모두 찾아요." />
      <Panel key={i} className="slide-in">
        <Who p={t.who} sub={t.med} n={i + 1} total={list.length} />
        <div className="mt-4 rounded-2xl border-2 border-dashed border-[#1B2559]/50 bg-[#F6FBEF] px-4 py-3">
          <h3 className="text-sm font-bold">약 봉투</h3>
          <ul className="mt-1 grid gap-x-4 sm:grid-cols-3">
            {t.bag.map((b) => <li key={b}>{b}</li>)}
          </ul>
        </div>
        <div className="mt-4 grid gap-2" role="group" aria-label="손님이 한 말">
          {t.says.map((s, k) => {
            const on = sel.includes(k);
            const look = shown ? (s.fix ? (on ? "border-[#1E8E55] bg-[#E3F7EC]" : "border-[#E0412E] bg-[#FFE9E5]") : on ? "border-[#C99A00] bg-[#FFF6D6]" : "border-[#1B2559]/25 bg-white") : on ? "border-[#1B2559] bg-[#1B2559] text-white" : "border-[#1B2559]/40 bg-white enabled:hover:border-[#1B2559]";
            return (
              <button
                key={s.t}
                disabled={shown}
                aria-pressed={on}
                onClick={() => setSel((v) => (on ? v.filter((x) => x !== k) : [...v, k]))}
                className={`rounded-2xl rounded-tl-none border-2 px-4 py-3 text-left leading-relaxed focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${look}`}
              >
                <span>"{s.t}"</span>
                {shown && s.fix && <span className="mt-1 block font-bold">{on ? "" : "놓침: "}{s.fix}</span>}
              </button>
            );
          })}
        </div>
      </Panel>
      {!shown ? (
        <>
          <p className="font-semibold">잘못 이해한 말이 {t.says.filter((s) => s.fix).length}개 있어요.</p>
          <Btn tone="primary" className="self-end" disabled={!sel.length} onClick={check}>고른 말 바로잡기</Btn>
        </>
      ) : (
        <>
          <Result tone={good ? "good" : "bad"} title={good ? "모두 바로잡았어요" : missed && extra ? `${missed}가지를 놓치고 맞는 말도 골랐어요` : missed ? `${missed}가지를 놓쳤어요` : "맞는 말도 골랐어요"} />
          <Btn tone="primary" className="self-end" onClick={next}>{i + 1 >= list.length ? "복약지도 마치기" : "다음 손님"}</Btn>
        </>
      )}
    </div>
  );
}
