import { useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Guide } from "./Parts";

const groups = ["모형 무기", "모의 탄약 상자"];
const slots = ["A", "B", "C"];
const tags = ["가", "나", "다", "라", "마", "바", "사", "아"];
const labels = groups.flatMap((group) => slots.map((slot) => `${group} ${slot}칸`));

function makeRound() {
  const [differentTag, differentCount, extra] = shuffle(labels);
  const extraDifference = pick(["tag", "count", null]);
  const roundTags = shuffle(tags);

  return labels.map((label, i) => {
    const tag = roundTags[i];
    const count = pick([2, 3, 4, 5]);
    const stockTag = label === differentTag || (label === extra && extraDifference === "tag") ? roundTags[labels.length] : tag;
    const stockCount = label === differentCount || (label === extra && extraDifference === "count") ? count - 1 : count;
    return { label, tag, count, stockTag, stockCount, differs: tag !== stockTag || count !== stockCount };
  });
}

export default function Inventory({ change, note, done, mem }: StageProps) {
  const [round] = useState(makeRound);
  const [at, setAt] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, boolean>>({});
  const [finished, setFinished] = useState(false);
  const checked = Object.keys(answers).length;
  const active = at === null ? null : round[at];
  const mistakes = round.filter((row, i) => answers[i] !== row.differs);

  function submit() {
    if (checked !== round.length || finished) return;
    setFinished(true);
    change({ perf: 12 - 5 * mistakes.length, hp: -2, stress: 2 + mistakes.length });
    if (mistakes.length) note("bad", `훈련 장비 ${mistakes.length}칸을 잘못 표시했어요.`);
    else note("good", "훈련 장비를 장부와 정확히 대조했어요.");
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={mistakes.length ? "bad" : "good"} emoji="📋" title={`${round.length}칸 중 ${round.length - mistakes.length}칸을 맞혔어요`} />
        {mistakes.length > 0 && (
          <Panel>
            <ul className="grid gap-2">
              {mistakes.map((row) => (
                <li key={row.label} className="flex flex-wrap justify-between gap-x-4">
                  <span className="font-bold">{row.label}</span>
                  <span>{row.tag !== row.stockTag ? "표식이 달라요" : row.differs ? "수량이 달라요" : "장부와 같아요"}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}
        <Btn tone="primary" className="self-end" onClick={done}>다음 근무로</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Guide mem={mem} goal="장부와 다른 칸을 표시해요." />
      <Panel className="flex flex-col gap-4 bg-[#F3EACF]!">
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group, groupIndex) => (
            <div key={group} className="rounded-2xl border-2 border-[#1B2559] bg-white p-3">
              <p className="mb-2 font-bold" id={`inventory-group-${groupIndex}`}>{group}</p>
              <div className="grid grid-cols-3 gap-2" role="group" aria-labelledby={`inventory-group-${groupIndex}`}>
                {slots.map((slot, slotIndex) => {
                  const i = groupIndex * slots.length + slotIndex;
                  const answered = answers[i] !== undefined;
                  return (
                    <Btn
                      key={slot}
                      data-inspection-slot={i}
                      tone={at === i ? "on" : "plain"}
                      className="flex min-h-12 items-center justify-center gap-1 px-1! py-1!"
                      aria-label={`${round[i].label}${answered ? " · 표시함" : ""}`}
                      aria-expanded={at === i}
                      onClick={() => setAt(at === i ? null : i)}
                    >
                      <span aria-hidden>{answered ? "✓" : "📦"}</span> {slot}
                    </Btn>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {at === null || !active ? (
          checked === 0 && <p className="text-center font-semibold">칸을 누르면 장부와 현장 표식이 나와요.</p>
        ) : (
          <div key={active.label} className="slide-in flex flex-col gap-3 rounded-2xl border-2 border-[#1B2559] bg-white p-3">
            <p className="text-center font-bold">{active.label}</p>
            <div className="grid grid-cols-2 gap-2">
              <div data-inspection-book>
                <StockLabel title="장부" tag={active.tag} count={active.count} />
              </div>
              <div data-inspection-stock>
                <StockLabel title="현장" tag={active.stockTag} count={active.stockCount} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Btn tone={answers[at] === false ? "on" : "plain"} aria-pressed={answers[at] === false} className="px-1!" onClick={() => setAnswers((prior) => ({ ...prior, [at]: false }))}>장부와 같아요</Btn>
              <Btn tone={answers[at] === true ? "on" : "plain"} aria-pressed={answers[at] === true} className="px-1!" onClick={() => setAnswers((prior) => ({ ...prior, [at]: true }))}>장부와 달라요</Btn>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-semibold tabular-nums" role="status">{checked}/{round.length}칸 확인</p>
          <Btn tone="primary" disabled={checked !== round.length} onClick={submit}>점검 결과 제출</Btn>
        </div>
      </Panel>
    </div>
  );
}

function StockLabel({ title, tag, count }: { title: string; tag: string; count: number }) {
  return (
    <figure className="rounded-xl border-2 border-[#1B2559]/25 bg-[#F3EACF]/50 p-2 text-center">
      <figcaption className="text-sm font-bold">{title}</figcaption>
      <p className="font-display text-xl" data-inventory-tag><span className="sr-only">표식 </span>{tag}</p>
      <p className="font-semibold tabular-nums" data-inventory-count>{count}개</p>
    </figure>
  );
}
