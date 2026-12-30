import { useState } from "react";
import { Btn, Panel, Result } from "../ui";
import type { StageProps } from "../types";
import { formatWon, getTaxCase, getTaxSummary } from "./data";

const rows = [
  { key: "outputVat", label: "매출세액" },
  { key: "inputVat", label: "공제할 매입세액" },
  { key: "due", label: "납부할 세액" },
] as const;

type Field = typeof rows[number]["key"];

export default function Filing({ mem, change, note, done }: StageProps) {
  const { shop, sales, reviewField } = getTaxCase(mem);
  const totals = getTaxSummary(mem);
  const [checked, setChecked] = useState<Field[]>([]);
  const [corrected, setCorrected] = useState(false);
  const [sent, setSent] = useState(false);

  function inspect(key: Field) {
    if (key === reviewField) setCorrected(true);
    else setChecked((current) => current.includes(key) ? current : [...current, key]);
  }

  function send() {
    if (!corrected || sent) return;
    change({ perf: checked.length ? 7 : 13, hp: -5 - checked.length, stress: -4 + checked.length * 3 });
    note("good", "금액을 대조하고 신고했어요.");
    note("hard", "마감 전에 숫자를 다시 확인해요.");
    setSent(true);
  }

  if (sent) {
    return (
      <div className="grid gap-4">
        <Result tone="good" title="모의 접수 완료" emoji="📨">
          {shop} · 납부할 세액 {formatWon(totals.due)}
        </Result>
        <Btn type="button" tone="primary" onClick={done} className="justify-self-end">접수 확인</Btn>
      </div>
    );
  }

  return (
    <Panel>
      <p className="font-bold">{shop} · 부가가치세 신고서</p>
      {!corrected && <p className="mt-1 text-sm">검산표와 금액이 다른 줄을 눌러 바로잡아요.</p>}
      <div className="mt-3 grid gap-2" role="group" aria-label="신고서 검토">
        <div aria-hidden="true" className="grid grid-cols-3 items-center gap-2 px-3 text-center text-sm font-bold">
          <span />
          <span>검산표</span>
          <span>신고서</span>
        </div>
        {rows.map(({ key, label }) => {
          const draft = !corrected && key === reviewField ? totals[key] + sales.fee / 11 : totals[key];
          const matches = checked.includes(key) || corrected;
          const className = "grid min-w-0 grid-cols-3 items-center gap-2 px-3 text-left text-sm tabular-nums sm:text-base";
          const cells = (
            <>
              <span>{label}</span>
              <span className="text-right">{formatWon(totals[key])}</span>
              <span className="text-right">{formatWon(draft)}</span>
            </>
          );
          return matches ? (
            <div
              key={key}
              className={`${className} rounded-2xl border-2 border-[#1B2559]/30 bg-[#E3F7EC] py-3 font-semibold`}
            >
              {cells}
            </div>
          ) : (
            <Btn
              key={key}
              type="button"
              aria-label={`${label}, 검산표 ${formatWon(totals[key])}, 신고서 ${formatWon(draft)}`}
              onClick={() => inspect(key)}
              className={className}
            >
              {cells}
            </Btn>
          );
        })}
      </div>

      <div className="mt-4" aria-live="polite">
        {corrected ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm"><strong>점주 확인</strong> · 납부할 세액 {formatWon(totals.due)}</p>
            <Btn type="button" tone="primary" onClick={send}>모의 신고 보내기</Btn>
          </div>
        ) : checked.length > 0 && <p className="text-sm">이 줄은 검산표와 같아요.</p>}
      </div>
    </Panel>
  );
}
