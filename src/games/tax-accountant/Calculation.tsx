import { useState, type FormEvent } from "react";
import { Btn, Panel, Result } from "../ui";
import type { StageProps } from "../types";
import { formatWon, getTaxSummary } from "./data";

const fields = [
  { key: "outputVat", label: "매출세액" },
  { key: "due", label: "납부할 세액" },
] as const;

type Field = typeof fields[number]["key"];

export default function Calculation({ mem, change, note, done }: StageProps) {
  const totals = getTaxSummary(mem);
  const [values, setValues] = useState<Record<Field, string>>({ outputVat: "", due: "" });
  const [errors, setErrors] = useState<Field[]>([]);
  const [neededCorrection, setNeededCorrection] = useState(false);
  const [finished, setFinished] = useState(false);

  function checkAmount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (finished) return;
    const incorrect = fields.filter(({ key }) => !values[key] || Number(values[key]) !== totals[key]);
    setErrors(incorrect.map(({ key }) => key));

    if (incorrect.length) {
      setNeededCorrection(true);
      return;
    }

    change({ perf: neededCorrection ? 4 : 15, hp: neededCorrection ? -10 : -6, stress: neededCorrection ? 5 : -2 });
    note(neededCorrection ? "bad" : "good", neededCorrection ? "세액을 다시 계산했어요." : "납부할 세액을 정확히 계산했어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="grid gap-4">
        <Result tone={neededCorrection ? "info" : "good"} title={`납부할 세액 ${formatWon(totals.due)}`} emoji="🧮">
          {formatWon(totals.outputVat)} − {formatWon(totals.inputVat)}
        </Result>
        <Btn type="button" tone="primary" onClick={done} className="justify-self-end">신고서 만들기</Btn>
      </div>
    );
  }

  return (
    <Panel>
      <dl className="grid gap-2 rounded-xl border border-[#1B2559]/25 bg-[#F3F8FF] p-3 sm:grid-cols-2">
        <div>
          <dt className="text-sm">부가세 포함 매출</dt>
          <dd className="font-bold tabular-nums">{formatWon(totals.gross)}</dd>
        </div>
        <div>
          <dt className="text-sm">공제할 매입세액</dt>
          <dd className="font-bold tabular-nums">{formatWon(totals.inputVat)}</dd>
        </div>
      </dl>
      <p className="my-3 text-sm">이 체험은 모든 매출에 세율 10%를 적용하고 별도 감면은 생략해요.</p>
      <form className="grid gap-4" onSubmit={checkAmount}>
        {fields.map(({ key, label }) => {
          const error = errors.includes(key);
          return (
            <div key={key}>
              <label className="font-bold" htmlFor={`tax-${key}`}>{label}</label>
              <p id={`tax-${key}-formula`} className="text-sm text-[#1B2559]/75">
                {key === "outputVat" ? "부가세 포함 매출 ÷ 11" : "매출세액 − 공제할 매입세액"}
              </p>
              <div className="relative mt-1">
                <input
                  id={`tax-${key}`}
                  inputMode="numeric"
                  value={values[key]}
                  aria-describedby={`tax-${key}-formula${error ? ` tax-${key}-error` : ""}`}
                  aria-invalid={error}
                  onChange={(event) => {
                    const value = event.currentTarget.value.normalize("NFKC").replace(/[^0-9]/g, "").slice(0, 10);
                    setValues((current) => ({ ...current, [key]: value }));
                    setErrors((current) => current.filter((field) => field !== key));
                  }}
                  className={`w-full rounded-xl border-2 py-2 pl-3 pr-10 font-semibold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${error ? "border-[#BD3426] bg-[#FFE9E5]" : "border-[#1B2559] bg-white"}`}
                />
                <span className="pointer-events-none absolute right-3 top-2.5 text-sm" aria-hidden="true">원</span>
              </div>
              {error && <p id={`tax-${key}-error`} role="status" className="mt-1 text-sm font-semibold text-[#A52C1F]">{formatWon(totals[key])}을 입력해요.</p>}
            </div>
          );
        })}
        <Btn type="submit" tone="primary" className="justify-self-end" disabled={!values.outputVat || !values.due}>세액 검산하기</Btn>
      </form>
    </Panel>
  );
}
