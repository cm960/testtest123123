import { useState, type FormEvent } from "react";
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
const toNumber = (text: string) => Number(text.replace(/\D/g, ""));

export default function Filing(props: StageProps) {
  const { mem, change, note, done } = props;
  const { shop, expenses } = getTaxCase(mem);
  const [filed, setFiled] = useState<Filed>(() => getFiled(mem));
  const totals = getTaxSummary(mem, filed);
  const answer = getTaxSummary(mem, Object.fromEntries(expenses.map((e) => [e.id, e.deductible ? "deduct" : "exclude"])));

  const [step, setStep] = useState<"formula" | "calc" | "review" | "sent">("formula");
  const [input, setInput] = useState<Record<Field, string>>({ outputVat: "", inputVat: "", due: "" });
  const [wrong, setWrong] = useState<Field[]>([]);
  const [misses, setMisses] = useState(0);
  const [typo] = useState<Field>(() => pick(rows.map((r) => r.key)));
  const [fixed, setFixed] = useState(false);
  const [checked, setChecked] = useState<Field[]>([]);

  const form = (key: Field) => (key === typo && !fixed ? mistype(totals[key]) : totals[key]);
  const wrongReceipts = expenses.filter((e) => filed[e.id] !== (e.deductible ? "deduct" : "exclude"));

  function calculate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const bad = rows.filter(({ key }) => toNumber(input[key]) !== totals[key]).map(({ key }) => key);
    setWrong(bad);
    if (bad.length) {
      setMisses((n) => n + 1);
      return;
    }
    change({ hp: -5, perf: misses ? 3 : 9, stress: misses ? 3 : 0 });
    if (!misses) note("good", "부가세를 한 번에 계산했어요.");
    else note("bad", `부가세를 ${misses}번 다시 계산했어요.`);
    setStep("review");
  }

  function fillIn() {
    setInput({ outputVat: formatNumber(totals.outputVat), inputVat: formatNumber(totals.inputVat), due: formatNumber(totals.due) });
    setWrong([]);
  }

  function inspect(key: Field) {
    if (key === typo) setFixed(true);
    else setChecked((current) => (current.includes(key) ? current : [...current, key]));
  }

  function toggle(id: string) {
    setFiled((current) => ({ ...current, [id]: current[id] === "deduct" ? "exclude" : "deduct" }));
  }

  function send() {
    const mistakes = wrongReceipts.length + (fixed ? 0 : 2);
    change({ hp: -5, perf: mistakes ? Math.max(-20, -5 * mistakes) : 20, stress: mistakes ? 6 : -4 });
    if (!mistakes) note("good", "틀린 곳 없이 신고했어요.");
    if (!fixed) note("bad", "잘못 옮긴 금액을 그대로 신고했어요.");
    if (wrongReceipts.length) note("bad", `증빙 ${wrongReceipts.length}장을 잘못 나눴어요.`);
    note("hard", "숫자 하나까지 다시 확인해야 했어요.");
    setStep("sent");
  }

  if (step === "sent") {
    const gap = form("due") - answer.due;
    const ok = fixed && !wrongReceipts.length;
    return (
      <div className="grid gap-4">
        <Result tone={ok ? "good" : "bad"} title={ok ? "바르게 신고했어요" : "신고를 고쳐야 해요"} emoji="📨">
          {ok
            ? `${shop} · 납부할 세액 ${formatWon(answer.due)}`
            : gap < 0
              ? `세금을 ${formatWon(-gap)} 적게 신고했어요. 점주가 나중에 더 내야 해요.`
              : gap > 0
                ? `세금을 ${formatWon(gap)} 많이 신고했어요. 돌려받으려면 다시 신청해야 해요.`
                : "납부할 세액은 맞지만 신고서의 다른 금액이 틀렸어요."}
        </Result>
        {!ok && (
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

  if (step === "formula") return <Calculation {...props} done={() => setStep("calc")} />;

  if (step === "calc") {
    return (
      <Panel>
        <dl className="grid gap-2 rounded-2xl bg-[#E9F4FF] p-3">
          <div className="flex flex-wrap justify-between gap-x-3"><dt>부가세 포함 매출</dt><dd className="font-bold tabular-nums">{formatWon(totals.gross)}</dd></div>
          <div className="flex flex-wrap justify-between gap-x-3"><dt>부가세 포함 공제 매입</dt><dd className="font-bold tabular-nums">{formatWon(totals.purchase)}</dd></div>
        </dl>
        <p className="mt-3 text-sm">부가세 포함 금액 = 물건값 10 + 부가세 1</p>
        <form className="mt-3 grid grid-cols-1 gap-3" onSubmit={calculate} noValidate>
          {rows.map(({ key, label }) => {
            const bad = wrong.includes(key);
            return (
              <div key={key} className="grid grid-cols-1 gap-1">
                <label htmlFor={`tax-${key}`} className="text-sm font-bold">{label}</label>
                <div className="flex items-center gap-2">
                  <input
                    id={`tax-${key}`}
                    inputMode="numeric"
                    autoComplete="off"
                    value={input[key]}
                    aria-invalid={bad}
                    aria-describedby={bad ? `tax-${key}-error` : undefined}
                    onChange={(event) => {
                      const raw = event.currentTarget.value.replace(/\D/g, "").slice(0, 9);
                      setInput((current) => ({ ...current, [key]: raw && formatNumber(Number(raw)) }));
                      setWrong((current) => current.filter((k) => k !== key));
                    }}
                    className={`min-h-12 w-full min-w-0 flex-1 rounded-xl! border-2! px-3 text-right text-lg font-bold tabular-nums focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${bad ? "border-[#E0412E]! bg-[#FFE9E5]!" : "border-[#1B2559]! bg-[#F7FAFE]!"}`}
                  />
                  <span className="font-bold">원</span>
                </div>
                {bad && (
                  <p id={`tax-${key}-error`} className="text-sm font-semibold text-[#981B0F]">
                    {key === "due" ? "매출세액에서 공제할 매입세액을 빼요." : `${key === "outputVat" ? "매출" : "공제 매입"}을 11로 나눠요.`}
                  </p>
                )}
              </div>
            );
          })}
          <div className="flex flex-wrap justify-end gap-3">
            {misses >= 2 && <Btn type="button" onClick={fillIn}>계산기로 채우기</Btn>}
            <Btn type="submit" tone="primary" disabled={rows.some(({ key }) => !input[key])}>계산 확인</Btn>
          </div>
        </form>
      </Panel>
    );
  }

  return (
    <div className="grid gap-4">
      <Callout>신고서로 옮길 때 실수가 생겼을 수 있어요. 틀린 줄은 눌러서 고쳐요.</Callout>
      <Panel>
        <h3 className="font-bold">{shop} · 부가세 신고서</h3>
        <div className="mt-3 grid gap-2">
          <div aria-hidden="true" className="grid grid-cols-3 gap-2 px-3 text-right text-sm font-bold"><span /><span>내 계산</span><span>신고서</span></div>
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

function formatNumber(amount: number) {
  return amount.toLocaleString("ko-KR");
}
