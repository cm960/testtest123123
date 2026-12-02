import { useState } from "react";
import type { EventCard, StageProps } from "./types";
import { Btn, Callout, Panel, Result } from "./ui";

/** 돌발 상황 카드를 하나씩 보여주고, 고른 결과와 '실제로는'을 알려준다. */
export function EventStage({ cards, change, note, done }: StageProps & { cards: EventCard[] }) {
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const card = cards[i];

  const choose = (k: number) => {
    const o = card.options[k];
    setChosen(k);
    change(o.d);
    note("hard", card.hard);
    if (o.kind !== "ok") note(o.kind, o.log ?? o.result);
  };

  const next = () => {
    setChosen(null);
    if (i + 1 >= cards.length) done();
    else setI(i + 1);
  };

  const o = chosen === null ? null : card.options[chosen];

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-[#1B2559]/70">
        돌발 상황 {i + 1} / {cards.length}
      </p>
      <Panel className="slide-in" key={i}>
        <div className="flex gap-4">
          <span className="text-5xl" aria-hidden>{card.emoji}</span>
          <div>
            <h3 className="text-xl font-bold">{card.title}</h3>
            <p className="mt-1 leading-relaxed">{card.text}</p>
          </div>
        </div>
      </Panel>
      {o === null && <p className="font-semibold">어떻게 할까요?</p>}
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
      {o && (
        <>
          <Result tone={o.kind === "good" ? "good" : o.kind === "bad" ? "bad" : "info"}>{o.result}</Result>
          <Callout title="실제로는 이래요">{card.real}</Callout>
          <Btn tone="primary" onClick={next} className="self-end">
            {i + 1 >= cards.length ? "이 일 마치기" : "다음 상황"}
          </Btn>
        </>
      )}
    </div>
  );
}
