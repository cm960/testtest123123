import { useState } from "react";
import { FolderOpen, ReceiptText } from "lucide-react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel } from "../ui";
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
  const sorted = Object.keys(filed).length;

  function file(id: string, folder: Folder) {
    setFiled((current) => ({ ...current, [id]: folder }));
    setPicked(null);
  }

  function review() {
    if (sorted !== receipts.length) return;
    const mistakes = receipts.filter((receipt) => filed[receipt.id] !== (receipt.deductible ? "deduct" : "exclude")).length;
    change({ hp: -8, perf: mistakes ? -2 * mistakes : 16, stress: mistakes ? 4 : 1 });
    if (mistakes) note("bad", `증빙 ${mistakes}장을 잘못 분류했어요.`);
    else note("good", "사업용 증빙을 골라냈어요.");
    note("hard", "영수증마다 사용처를 따져 봤어요.");
    done();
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
            return (
              <button
                key={receipt.id}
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
                className={`grid min-h-18 cursor-grab content-start gap-1 rounded-xl border-2 border-[#1B2559] px-3 py-2 text-left text-sm active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${picked === receipt.id ? "bg-[#1B2559] text-white" : "bg-[#F7FAFE]"}`}
              >
                <span className="flex flex-wrap items-baseline justify-between gap-x-2 font-bold">
                  {receipt.item}<span className="whitespace-nowrap tabular-nums">{formatWon(receipt.amount)}</span>
                </span>
                <span>{receipt.proof}</span>
                {folder && <span className="text-xs font-semibold">{folders.find(({ id }) => id === folder)?.label} 서류함</span>}
              </button>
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
      <Btn type="button" tone="primary" className="self-end" disabled={sorted !== receipts.length} onClick={review}>분류 제출</Btn>
    </div>
  );
}
