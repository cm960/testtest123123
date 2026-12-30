import { useState } from "react";
import { FolderOpen, ReceiptText } from "lucide-react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { formatWon, getTaxCase } from "./data";

const folders = [
  { id: "deduct", label: "공제" },
  { id: "exclude", label: "공제 제외" },
] as const;

type Folder = (typeof folders)[number]["id"];

export default function Expenses({ change, note, done, mem }: StageProps) {
  const [receipts] = useState(() => shuffle(getTaxCase(mem).expenses));
  const [picked, setPicked] = useState<string | null>(null);
  const [filed, setFiled] = useState<Partial<Record<string, Folder>>>({});
  const [corrected, setCorrected] = useState(false);
  const [finished, setFinished] = useState(false);

  const sorted = Object.keys(filed).length;
  const inputVat = receipts.reduce((sum, receipt) => filed[receipt.id] === "deduct" ? sum + receipt.amount / 11 : sum, 0);

  function file(id: string, folder: Folder) {
    setFiled((current) => ({ ...current, [id]: folder }));
    setPicked(null);
  }

  function review() {
    if (sorted < receipts.length || finished) return;
    const needsCorrection = receipts.some((receipt) => filed[receipt.id] !== (receipt.deductible ? "deduct" : "exclude"));
    if (needsCorrection) {
      setCorrected(true);
      return;
    }

    mem.taxInputVat = inputVat;
    change({ hp: -8, perf: corrected ? 6 : 16, stress: corrected ? 4 : 1 });
    if (corrected) note("bad", "증빙을 다시 분류했어요.");
    else note("good", "사업용 증빙을 골라냈어요.");
    note("hard", "영수증마다 사용처를 따져 봤어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={corrected ? "info" : "good"} title="매입 증빙 분류 완료" emoji="🗂️">
          공제할 매입세액 {formatWon(inputVat)}
        </Result>
        <Btn type="button" tone="primary" className="self-end" onClick={done}>다음</Btn>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold">증빙을 누른 뒤 넣을 서류함을 눌러요.</p>
      <Panel className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold"><ReceiptText aria-hidden size={19} /> 매입 증빙</h2>
          <span aria-live="polite" className="text-sm tabular-nums">{sorted}/{receipts.length}</span>
        </div>
        <div className="grid gap-2 min-[360px]:grid-cols-2">
          {receipts.map((receipt) => {
            const folder = filed[receipt.id];
            const needsReview = corrected && folder !== (receipt.deductible ? "deduct" : "exclude");
            return (
              <div key={receipt.id} className="grid content-start gap-1">
                <button
                  type="button"
                  draggable
                  aria-pressed={picked === receipt.id}
                  onDragStart={(event) => {
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("application/x-tax-expense", receipt.id);
                    setPicked(receipt.id);
                  }}
                  onDragEnd={() => setPicked(null)}
                  onClick={() => setPicked((current) => current === receipt.id ? null : receipt.id)}
                  className={`grid min-h-18 cursor-grab rounded-xl border-2 px-3 py-2 text-left text-sm active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${picked === receipt.id ? "border-[#1B2559] bg-[#1B2559] text-white" : needsReview ? "border-[#E0412E] bg-[#FFE9E5]" : "border-[#1B2559] bg-[#F7FAFE]"}`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-2 font-bold">
                    {receipt.item}<span className="whitespace-nowrap tabular-nums">{formatWon(receipt.amount)}</span>
                  </span>
                  <span>{receipt.proof}</span>
                  {folder && <span className="mt-0.5 text-xs font-semibold">{folders.find(({ id }) => id === folder)?.label} 서류함</span>}
                </button>
                {needsReview && <p className="px-1 text-sm font-semibold text-[#981B0F]">{receipt.reason}</p>}
              </div>
            );
          })}
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-3">
        {folders.map(({ id, label }) => (
          <Btn
            key={id}
            type="button"
            disabled={!picked}
            className="flex min-h-18 flex-wrap items-center justify-center gap-x-2 gap-y-1"
            onClick={() => { if (picked) file(picked, id); }}
            onDragOver={(event) => { if (picked) event.preventDefault(); }}
            onDrop={(event) => {
              event.preventDefault();
              if (picked && event.dataTransfer.getData("application/x-tax-expense") === picked) file(picked, id);
            }}
          >
            <FolderOpen aria-hidden size={20} /> {label}
            <span className="shrink-0 text-sm tabular-nums">{Object.values(filed).filter((folder) => folder === id).length}장</span>
          </Btn>
        ))}
      </div>
      <Btn type="button" tone="primary" className="self-end" disabled={sorted !== receipts.length} onClick={review}>분류 확인</Btn>
    </div>
  );
}
