import { useState } from "react";
import { pick, shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { Guide } from "./Parts";

const groups = [
  { label: "소총", unit: "정", names: ["K2 소총", "K2C1 소총", "K14 저격용 소총"] },
  { label: "탄약 상자", unit: "상자", names: ["KM193 보통탄", "KM196 예광탄", "KM200 공포탄"] },
];
const slots = [1, 2, 3];
const bins = groups.flatMap((group) => slots.map((slot) => ({ ...group, label: `${group.label} ${slot}번 칸` })));

function makeRound() {
  const [differentName, differentCount, extra] = shuffle(bins);
  const extraDifference = pick(["name", "count", null]);
  const names = groups.flatMap((group) => shuffle(group.names));

  return bins.map((bin, i) => {
    const name = names[i];
    const count = pick([2, 3, 4, 5]);
    const stockName = bin === differentName || (bin === extra && extraDifference === "name")
      ? pick(bin.names.filter((other) => other !== name))
      : name;
    const stockCount = bin === differentCount || (bin === extra && extraDifference === "count") ? count - 1 : count;
    return { label: bin.label, unit: bin.unit, name, count, stockName, stockCount, differs: name !== stockName || count !== stockCount };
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
                  <span>{row.name !== row.stockName ? "품목이 달라요" : row.differs ? "수량이 달라요" : "장부와 같아요"}</span>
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
      <Guide mem={mem} goal="칸을 눌러 장부와 현장 기록을 비교해요." />
      <Panel className="flex flex-col gap-4 bg-[#F3EACF]!">
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group, groupIndex) => (
            <div key={group.label} className="rounded-2xl border-2 border-[#1B2559] bg-white p-3">
              <p className="mb-2 font-bold" id={`inventory-group-${groupIndex}`}>{group.label}</p>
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
                      <span aria-hidden>{answered ? "✓" : "📦"}</span> {slot}번
                    </Btn>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {at !== null && active && (
          <div key={active.label} className="slide-in flex flex-col gap-3 rounded-2xl border-2 border-[#1B2559] bg-white p-3">
            <p className="text-center font-bold">{active.label}</p>
            <div className="grid grid-cols-2 gap-2">
              <div data-inspection-book>
                <StockLabel title="장부" name={active.name} count={active.count} unit={active.unit} />
              </div>
              <div data-inspection-stock>
                <StockLabel title="현장" name={active.stockName} count={active.stockCount} unit={active.unit} />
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

function StockLabel({ title, name, count, unit }: { title: string; name: string; count: number; unit: string }) {
  return (
    <figure className="flex h-full flex-col items-center justify-between gap-1 rounded-xl border-2 border-[#1B2559]/25 bg-[#F3EACF]/50 p-2 text-center">
      <figcaption className="text-sm font-bold">{title}</figcaption>
      <p className="break-keep font-bold leading-tight" data-inventory-name>{name}</p>
      <p className="font-semibold tabular-nums" data-inventory-count>{count}{unit}</p>
    </figure>
  );
}
