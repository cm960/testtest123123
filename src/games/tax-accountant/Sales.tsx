import { useState } from "react";
import { BookOpen, ReceiptText } from "lucide-react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel, Result } from "../ui";
import { formatWon, getTaxCase } from "./data";

const slots = { card: "매장 카드", cash: "매장 현금", orders: "온라인 주문" } as const;
type Slot = keyof typeof slots;
type Entry = Slot | "fee" | "deposit";

type LedgerRow = {
  id: number;
  slot: Slot;
  entry: Entry | null;
  removed: boolean;
};

const draft: LedgerRow[] = [
  { id: 0, slot: "card", entry: "card", removed: false },
  { id: 1, slot: "card", entry: "card", removed: false },
  { id: 2, slot: "cash", entry: null, removed: false },
  { id: 3, slot: "orders", entry: "deposit", removed: false },
];

const hints: Record<Slot, string> = {
  card: "카드 결제 합계를 장부 한 줄에 기록해요.",
  cash: "매장 현금 줄을 결제 자료와 맞춰요.",
  orders: "온라인 매출은 수수료를 빼기 전 고객이 결제한 금액이에요.",
};

const salesTransferType = "application/x-tax-sales";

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
  const [ledger, setLedger] = useState(() => shuffle(draft));
  const [discrepancies, setDiscrepancies] = useState<Slot[]>([]);
  const [retried, setRetried] = useState(false);
  const [finished, setFinished] = useState(false);

  const activeRows = ledger.filter((row) => !row.removed);
  const gross = activeRows.reduce((sum, { entry }) => sum + (entry ? entries[entry].amount : 0), 0);
  const hint = discrepancies.length > 0 ? hints[discrepancies[0]] : null;

  function editRow(row: LedgerRow, edit: Partial<Pick<LedgerRow, "entry" | "removed">>) {
    setLedger((current) => current.map((item) => item.id === row.id ? { ...item, ...edit } : item));
    setDiscrepancies((current) => current.filter((slot) => slot !== row.slot));
    setPicked(null);
  }

  function review() {
    if (finished) return;
    const mismatches = (["orders", "card", "cash"] as const).filter((slot) => {
      const matchingRows = activeRows.filter((row) => row.slot === slot);
      return matchingRows.length !== 1 || matchingRows[0].entry !== slot;
    });
    if (mismatches.length > 0) {
      setDiscrepancies(mismatches);
      setRetried(true);
      return;
    }

    mem.taxGrossSales = gross;
    change({ hp: -8, perf: retried ? 6 : 15, stress: retried ? 4 : 1 });
    if (retried) note("bad", "장부의 매출을 다시 맞췄어요.");
    else note("good", "매출과 입금액을 구분했어요.");
    setFinished(true);
  }

  if (finished) {
    return (
      <div className="flex flex-col gap-4">
        <Result tone={retried ? "info" : "good"} title="매출 대조 완료" emoji="📒">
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
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData(salesTransferType, id);
          setPicked(id);
        }}
        onDragEnd={() => setPicked(null)}
        onClick={() => setPicked((current) => current === id ? null : id)}
        className={`flex min-h-11 w-full cursor-grab flex-wrap items-center justify-between gap-x-2 rounded-xl border-2 border-[#1B2559] px-2 py-1.5 text-left text-sm active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] sm:px-3 ${picked === id ? "bg-[#1B2559] text-white" : "bg-white"}`}
      >
        <span>{entry.label}</span>
        <strong className="whitespace-nowrap tabular-nums">{formatWon(entry.amount)}</strong>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm font-semibold">금액을 끌거나 눌러 옮기고, 겹친 줄은 지워요.</p>
      <div className="grid items-start gap-4 sm:grid-cols-2">
        <Panel className="grid gap-2">
          <h2 className="flex items-center gap-2 font-bold"><ReceiptText aria-hidden size={19} /> 결제 자료</h2>
          <div className="grid grid-cols-2 items-start gap-2 sm:grid-cols-1">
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
          </div>
        </Panel>
        <Panel className="grid gap-2">
          <h2 className="flex items-center gap-2 font-bold"><BookOpen aria-hidden size={19} /> 매출 장부</h2>
          <ol className="grid gap-2">
            {ledger.map((row, index) => {
              const { slot, entry, removed } = row;
              const label = slots[slot];
              const needsReview = discrepancies.includes(slot) && (!removed || !activeRows.some((item) => item.slot === slot));
              const rowStyle = needsReview ? "border-[#E0412E] bg-[#FFE9E5]"
                : picked && !removed ? "border-dashed border-[#3A7BFF] bg-[#E9F4FF]"
                : "border-[#1B2559]/35 bg-[#F7FAFE]";
              return (
                <li key={row.id} className={`flex items-stretch gap-1 rounded-xl border-2 ${rowStyle} ${removed ? "border-dashed" : ""}`}>
                  <button
                    type="button"
                    disabled={!picked || removed}
                    onClick={() => { if (picked) editRow(row, { entry: picked }); }}
                    onDragOver={(event) => {
                      if (!removed && event.dataTransfer.types.includes(salesTransferType)) event.preventDefault();
                    }}
                    onDrop={(event) => {
                      event.preventDefault();
                      if (!removed && picked && event.dataTransfer.getData(salesTransferType) === picked) {
                        editRow(row, { entry: picked });
                      }
                    }}
                    className="grid min-h-14 flex-1 content-center gap-0.5 rounded-lg px-2 py-1.5 text-left text-sm focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] sm:px-3"
                  >
                    <span className="flex flex-wrap items-baseline justify-between gap-x-2">
                      <span className={`font-bold ${removed ? "line-through" : ""}`}>{label}</span>
                      <span className="whitespace-nowrap tabular-nums">
                        {removed ? "지운 줄" : entry ? formatWon(entries[entry].amount) : "비어 있음"}
                      </span>
                    </span>
                    {entry && !removed && <span className="text-xs text-[#1B2559]/80">{entries[entry].label}</span>}
                    {needsReview && <span className="text-xs font-bold text-[#981B0F]">다시 확인</span>}
                  </button>
                  {entry && (
                    <button
                      type="button"
                      aria-label={`장부 ${index + 1}번째 줄 ${label} ${removed ? "되돌리기" : "지우기"}`}
                      onClick={() => editRow(row, { removed: !removed })}
                      className="min-w-11 shrink-0 self-stretch rounded-r-lg border-l border-[#1B2559]/25 px-2 text-xs font-bold hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
                    >
                      {removed ? "되돌리기" : "지우기"}
                    </button>
                  )}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap justify-between gap-x-2 border-t-2 border-dashed border-[#1B2559]/35 pt-2 font-bold">
            <span>매출 합계</span><span className="whitespace-nowrap tabular-nums">{formatWon(gross)}</span>
          </div>
          <p className={hint ? "text-sm text-[#981B0F]" : "sr-only"} role="status">{hint}</p>
        </Panel>
      </div>
      <Btn type="button" tone="primary" className="self-end" onClick={review}>장부 대조</Btn>
    </div>
  );
}
