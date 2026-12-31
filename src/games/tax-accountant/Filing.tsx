import { useState } from "react";
import { pick, type StageProps } from "../types";
import { Btn, Callout, Panel, Result } from "../ui";
import Calculation from "./Calculation";
import { formatWon, getFiled, getTaxCase, getTaxSummary, mistype, type Filed } from "./data";

const rows = [
  { key: "outputVat", label: "매출세액" },
  { key: "inputVat", label: "공제할 매입세액" },
  { key: "due", label: "납부할 세액" },
] as const;

type Field = (typeof rows)[number]["key"];

export default function Filing(props: StageProps) {
  const { mem, change, note, done } = props;
  const { shop, expenses } = getTaxCase(mem);
  const [filed, setFiled] = useState<Filed>(() => getFiled(mem));
  const totals = getTaxSummary(mem, filed);
  const answer = getTaxSummary(mem, Object.fromEntries(expenses.map((e) => [e.id, e.deductible ? "deduct" : "exclude"])));

  const [formulaCorrect, setFormulaCorrect] = useState<boolean | null>(null);
  const [sent, setSent] = useState(false);
  const [typo] = useState<Field>(() => pick(rows.map((r) => r.key)));
  const [fixed, setFixed] = useState(false);
  const [checked, setChecked] = useState<Field[]>([]);

  const form = (key: Field) => (key === typo && !fixed ? mistype(totals[key]) : totals[key]);
  const wrongReceipts = expenses.filter((e) => filed[e.id] !== (e.deductible ? "deduct" : "exclude"));

  function inspect(key: Field) {
    if (key === typo) setFixed(true);
    else setChecked((current) => (current.includes(key) ? current : [...current, key]));
  }

  function toggle(id: string) {
    setFiled((current) => ({ ...current, [id]: current[id] === "deduct" ? "exclude" : "deduct" }));
  }

  function send() {
    if (formulaCorrect === null || sent) return;
    change({ hp: -8, perf: formulaCorrect ? 15 : 5, stress: formulaCorrect ? -2 : 5 });
    if (formulaCorrect) note("good", "계산할 항목을 맞게 골랐어요.");
    else note("bad", "계산 항목 선택이 아쉬웠어요.");
    const mistakes = wrongReceipts.length + (fixed ? 0 : 2);
    change({ hp: -5, perf: mistakes ? Math.max(-12, -4 * mistakes) : 15, stress: mistakes ? 6 : -4 });
    if (!mistakes) note("good", "신고서에 금액을 바르게 옮겼어요.");
    if (!fixed) note("bad", "잘못 옮긴 금액을 그대로 신고했어요.");
    if (wrongReceipts.length) note("bad", `증빙 ${wrongReceipts.length}장을 잘못 나눴어요.`);
    note("hard", "숫자 하나까지 다시 확인해야 했어요.");
    setSent(true);
  }

  if (sent) {
    const gap = form("due") - answer.due;
    const returnCorrect = fixed && !wrongReceipts.length;
    return (
      <div className="grid gap-4">
        {returnCorrect && formulaCorrect && (
          <Result tone="good" title="바르게 신고했어요" emoji="📨">
            {shop} · 납부할 세액 {formatWon(answer.due)}
          </Result>
        )}
        {!returnCorrect && (
          <Result tone="bad" title="신고를 고쳐야 해요" emoji="📨">
            {gap < 0
              ? `세금을 ${formatWon(-gap)} 적게 신고했어요.`
              : gap > 0
                ? `세금을 ${formatWon(gap)} 많이 신고했어요.`
                : "납부세액 외에 고칠 항목이 있어요."}
          </Result>
        )}
        {!formulaCorrect && (
          <Result tone="bad" title="계산 항목이 아쉬워요">
            매출세액에서 공제할 매입세액을 빼요.
          </Result>
        )}
        {!returnCorrect && (
          <Panel>
            <h3 className="font-bold">신고서에서 틀린 곳</h3>
            <ul className="mt-2 grid gap-2 text-sm sm:text-base">
              {!fixed && (
                <li>
                  <b>{rows.find((r) => r.key === typo)!.label}</b> · {formatWon(totals[typo])}을 {formatWon(form(typo))}으로 적었어요.
                </li>
              )}
              {wrongReceipts.map((e) => (
                <li key={e.id}><b>{e.item}</b> · {e.why}</li>
              ))}
            </ul>
            <p className="mt-3 border-t-2 border-dashed border-[#1B2559]/30 pt-3 font-bold">바른 납부세액 {formatWon(answer.due)}</p>
          </Panel>
        )}
        <Btn type="button" tone="primary" onClick={done} className="justify-self-end">신고 마치기</Btn>
      </div>
    );
  }

  if (formulaCorrect === null) return <Calculation mem={mem} onSubmit={setFormulaCorrect} />;

  return (
    <div className="grid gap-4">
      <Callout>신고서로 옮길 때 실수가 생겼을 수 있어요. 틀린 줄은 눌러서 고쳐요.</Callout>
      <Panel>
        <h3 className="font-bold">{shop} · 부가세 신고서</h3>
        <div className="mt-3 grid gap-2">
          <div aria-hidden="true" className="grid grid-cols-3 gap-2 px-3 text-right text-sm font-bold"><span /><span>계산서</span><span>신고서</span></div>
          {rows.map(({ key, label }) => {
            const seen = checked.includes(key) || (fixed && key === typo);
            return (
              <button
                key={key}
                type="button"
                onClick={() => inspect(key)}
                className={`grid min-h-12 grid-cols-3 items-center gap-2 rounded-2xl border-2 border-[#1B2559] px-3 py-2 text-left text-sm tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] sm:text-base ${seen ? "bg-[#E3F7EC]" : "bg-white"}`}
              >
                <span className="font-semibold">{label}</span>
                <span className="text-right">{formatWon(totals[key])}</span>
                <span className="text-right font-bold">{formatWon(form(key))}</span>
              </button>
            );
          })}
        </div>
      </Panel>
      <Panel>
        <h3 className="font-bold">증빙 다시 보기</h3>
        <p className="mt-1 text-sm">잘못 나눈 증빙은 눌러서 바꿔요.</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {expenses.map((e) => {
            const on = filed[e.id] === "deduct";
            return (
              <button
                key={e.id}
                type="button"
                aria-pressed={on}
                aria-label={`${e.item}, ${e.proof}, ${on ? "공제" : "제외"}`}
                onClick={() => toggle(e.id)}
                className="flex items-center justify-between gap-2 rounded-xl border-2 border-[#1B2559] bg-white px-3 py-2 text-left text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
              >
                <span className="min-w-0"><b className="block">{e.item}</b>{e.proof}</span>
                <span className={`shrink-0 rounded-full border-2 border-[#1B2559] px-2 py-0.5 font-bold ${on ? "bg-[#BDEBC8]" : "bg-[#E8ECF4]"}`}>{on ? "공제" : "제외"}</span>
              </button>
            );
          })}
        </div>
      </Panel>
      <Btn type="button" tone="primary" onClick={send} className="justify-self-end">모의 신고 보내기</Btn>
    </div>
  );
}
