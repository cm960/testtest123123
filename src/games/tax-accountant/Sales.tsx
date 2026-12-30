import { useState } from "react";
import { BookOpen, ReceiptText } from "lucide-react";
import type { StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { formatWon, getTaxCase } from "./data";

const slots = [
  { id: "card", label: "매장 카드" },
  { id: "cash", label: "매장 현금" },
  { id: "orders", label: "온라인 주문" },
] as const;

type Slot = (typeof slots)[number]["id"];
type Entry = Slot | "fee" | "deposit";

export default function Sales({ change, note, done, mem }: StageProps) {
  const { channel, sales } = getTaxCase(mem);
  const entries: Record<Entry, { label: string; amount: number }> = {
    card: { label: "카드 결제 합계", amount: sales.card },
    cash: { label: "현금영수증 합계", amount: sales.cash },
    orders: { label: "고객 결제 합계", amount: sales.orders },
    fee: { label: "차감 수수료", amount: -sales.fee },
    deposit: { label: "계좌 입금액", amount: sales.orders - sales.fee },
  };
  const [picked, setPicked] = useState<Entry | null>(null);
  const [ledger, setLedger] = useState<Partial<Record<Slot, Entry>>>({});
  const [firstMistakes, setFirstMistakes] = useState<number | null>(null);
  const [finished, setFinished] = useState(false);

  const filled = Object.keys(ledger).length;
  const gross = Object.values(ledger).reduce((sum, entry) => sum + entries[entry].amount, 0);

  function move(entry: Entry, slot: Slot) {
    setLedger((current) => {
      const next = { ...current };
      const previousSlot = slots.find(({ id }) => next[id] === entry);
      if (previousSlot) delete next[previousSlot.id];
      next[slot] = entry;
      return next;
    });
    setPicked(null);
  }

  function review() {
    if (filled < slots.length || finished) return;
    const mistakes = slots.filter(({ id }) => ledger[id] !== id).length;
    if (mistakes) {
      setFirstMistakes((first) => first ?? mistakes);
      return;
    }

    mem.taxGrossSales = gross;
    change({ hp: -8, perf: firstMistakes === null ? 15 : 6, stress: firstMistakes === null ? 1 : 4 });
    if (firstMistakes === null) note("good", "매출과 입금액을 구분했어요.");
    else note("bad", "장부의 매출을 다시 맞췄어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={firstMistakes === null ? "good" : "info"} title="매출 대조 완료" emoji="📒">
          부가세 포함 매출 {formatWon(gross)}
        </Result>
        <Btn type="button" tone="primary" className="self-end" onClick={done}>다음</Btn>
      </div>
    );
  }

  function slip(id: Entry) {
    const entry = entries[id];
    return (
      <button
        type="button"
        aria-pressed={picked === id}
        draggable
        onDragStart={(event) => {
          event.dataTransfer.effectAllowed = "move";
          event.dataTransfer.setData("application/x-tax-sales", id);
          setPicked(id);
        }}
        onDragEnd={() => setPicked(null)}
        onClick={() => setPicked((current) => current === id ? null : id)}
        className={`flex min-h-11 w-full cursor-grab flex-wrap items-center justify-between gap-x-2 rounded-xl border-2 border-[#1B2559] px-3 py-2 text-left text-sm active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${picked === id ? "bg-[#1B2559] text-white" : "bg-white"}`}
      >
        <span>{entry.label}</span>
        <strong className="whitespace-nowrap tabular-nums">{formatWon(entry.amount)}</strong>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold">자료의 금액을 누른 뒤 장부의 칸을 눌러 옮겨요.</p>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Panel className="grid gap-2">
          <h2 className="flex items-center gap-2 font-bold"><ReceiptText aria-hidden size={19} /> 결제 자료</h2>
          <div className="grid gap-1.5 rounded-2xl bg-[#E9F4FF] p-2.5">
            <h3 className="text-sm font-bold">매장 결제</h3>
            {slip("card")}
            {slip("cash")}
          </div>
          <div className="grid gap-1.5 rounded-2xl bg-[#FFF3D8] p-2.5">
            <h3 className="text-sm font-bold">{channel} 정산서</h3>
            {slip("orders")}
            {slip("fee")}
            {slip("deposit")}
          </div>
        </Panel>
        <Panel className="grid gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold"><BookOpen aria-hidden size={19} /> 매출 장부</h2>
            <span aria-live="polite" className="text-sm tabular-nums">{filled}/{slots.length}</span>
          </div>
          {slots.map(({ id, label }) => {
            const entry = ledger[id];
            const needsReview = firstMistakes !== null && entry !== id;
            return (
              <button
                key={id}
                type="button"
                disabled={!picked}
                onClick={() => { if (picked) move(picked, id); }}
                onDragOver={(event) => { if (picked) event.preventDefault(); }}
                onDrop={(event) => {
                  event.preventDefault();
                  if (picked && event.dataTransfer.getData("application/x-tax-sales") === picked) move(picked, id);
                }}
                className={`grid min-h-14 grid-cols-[1fr_auto] items-center gap-x-1 rounded-xl border-2 px-3 py-2 text-left text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${needsReview ? "border-[#E0412E] bg-[#FFE9E5]" : picked ? "border-dashed border-[#3A7BFF] bg-[#E9F4FF]" : "border-[#1B2559]/35 bg-[#F7FAFE]"}`}
              >
                <span className="font-bold">{label}</span>
                <span className="whitespace-nowrap text-right tabular-nums">{entry ? formatWon(entries[entry].amount) : "비어 있음"}</span>
                {entry && <span className="col-span-2 text-xs text-[#1B2559]/80">{entries[entry].label}</span>}
                {needsReview && <span className="col-span-2 text-xs font-bold text-[#981B0F]">다시 확인</span>}
              </button>
            );
          })}
          <div className="flex flex-wrap justify-between gap-x-2 border-t-2 border-dashed border-[#1B2559]/35 pt-2 font-bold">
            <span>매출 합계</span><span className="whitespace-nowrap tabular-nums">{formatWon(gross)}</span>
          </div>
          {firstMistakes !== null && ledger.orders !== "orders" && (
            <p className="text-sm text-[#981B0F]" role="status">온라인 매출은 수수료를 빼기 전 고객이 결제한 금액이에요.</p>
          )}
        </Panel>
      </div>
      <Btn type="button" tone="primary" className="self-end" disabled={filled !== slots.length} onClick={review}>장부 대조</Btn>
    </div>
  );
}
