import { useState, type FormEvent } from "react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel } from "../ui";
import { getTaxCase } from "./data";

const fields = [
  { key: "add", label: "더할 항목" },
  { key: "subtract", label: "뺄 항목" },
] as const;

export default function Calculation({ mem, change, note, done }: StageProps) {
  const { channel } = getTaxCase(mem);
  const [options] = useState(() => shuffle([
    { id: "outputVat", label: "매출세액" },
    { id: "inputVat", label: "공제할 매입세액" },
    { id: "gross", label: "부가세 포함 매출" },
    { id: "deposit", label: `${channel} 입금액` },
  ]));
  const [selected, setSelected] = useState({ add: "", subtract: "" });
  const ready = Boolean(selected.add && selected.subtract);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    const correct = selected.add === "outputVat" && selected.subtract === "inputVat";
    change({ perf: correct ? 15 : -8, hp: -6, stress: correct ? -2 : 5 });
    if (correct) note("good", "납부세액에 필요한 항목을 골랐어요.");
    else note("bad", "납부세액 계산 항목을 잘못 골랐어요.");
    done();
  }

  return (
    <Panel>
      <form className="grid gap-4" onSubmit={submit}>
        <fieldset>
          <legend className="mb-3 font-bold">납부세액 계산식</legend>
          <div className="grid gap-3 min-[480px]:grid-cols-2">
            {fields.map(({ key, label }) => (
              <div key={key} className="grid min-w-0 gap-1 font-semibold">
                <label htmlFor={`tax-${key}`} className="text-sm">{label}</label>
                <select
                  id={`tax-${key}`}
                  value={selected[key]}
                  onChange={(event) => {
                    const value = event.currentTarget.value;
                    setSelected((current) => ({ ...current, [key]: value }));
                  }}
                  className="min-h-12 w-full rounded-xl border-2 border-[#1B2559] bg-[#F7FAFE] px-3 py-2 text-base focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
                >
                  <option value="" disabled>항목 선택</option>
                  {options.map(({ id, label }) => <option key={id} value={id}>{label}</option>)}
                </select>
              </div>
            ))}
          </div>
        </fieldset>
        <Btn type="submit" tone="primary" className="justify-self-end" disabled={!ready}>계산 항목 제출</Btn>
      </form>
    </Panel>
  );
}
