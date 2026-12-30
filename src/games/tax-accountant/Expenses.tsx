import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import { ArrowLeft, ArrowRight, ReceiptText, Undo2 } from "lucide-react";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel } from "../ui";
import { formatWon, getTaxCase } from "./data";
import { cancelNativeTouchMove } from "./touch";

const folders = [
  { id: "exclude", label: "공제 제외", Arrow: ArrowLeft },
  { id: "deduct", label: "공제", Arrow: ArrowRight },
] as const;

type Folder = (typeof folders)[number]["id"];
type Receipt = ReturnType<typeof getTaxCase>["expenses"][number];
type Gesture = { pointerId: number; x: number; y: number; axis: "x" | "y" | null };

function ReceiptPaper({ receipt }: { receipt: Receipt }) {
  return (
    <div className="flex min-h-36 flex-col justify-center gap-2 rounded-xl border-2 border-[#1B2559] bg-[#FFFDF6] px-4 py-3 shadow-[2px_2px_0_#1B2559]">
      <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1 border-b border-dashed border-[#1B2559]/35 pb-2">
        <h3 className="font-bold">{receipt.item}</h3>
        <strong className="whitespace-nowrap tabular-nums">{formatWon(receipt.amount)}</strong>
      </div>
      <p className="text-sm">{receipt.proof}</p>
    </div>
  );
}

export default function Expenses({ change, note, done, mem }: StageProps) {
  const [receipts] = useState(() => shuffle(getTaxCase(mem).expenses));
  const [filed, setFiled] = useState<Folder[]>([]);
  const [offset, setOffset] = useState(0);
  const [exit, setExit] = useState<{ index: number; folder: Folder; offset: number } | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const paper = useRef<HTMLDivElement>(null);
  const submitted = useRef(false);

  const sorted = filed.length;
  const remaining = receipts.length - sorted;
  const receipt = receipts[sorted];
  const destination = offset === 0 ? null : offset < 0 ? "exclude" : "deduct";

  useEffect(() => {
    if (paper.current) return cancelNativeTouchMove(paper.current, () => gesture.current?.axis === "x");
  }, []);

  function clearGesture() {
    gesture.current = null;
    setOffset(0);
  }

  function file(folder: Folder, start = 0) {
    if (!receipt || submitted.current) return;
    clearGesture();
    setExit({ index: sorted, folder, offset: start });
    setFiled([...filed, folder]);
  }

  function undo() {
    if (!sorted || submitted.current) return;
    clearGesture();
    setExit(null);
    setFiled(filed.slice(0, -1));
    paper.current?.focus({ preventScroll: true });
  }

  function startSwipe(event: PointerEvent<HTMLDivElement>) {
    if (!receipt || !event.isPrimary || event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, axis: null };
    if (event.pointerType === "mouse") event.currentTarget.focus({ preventScroll: true });
  }

  function moveSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (!swipe.axis && Math.max(Math.abs(x), Math.abs(y)) >= 8) {
      swipe.axis = Math.abs(x) > Math.abs(y) ? "x" : "y";
    }
    if (swipe.axis === "x") setOffset(Math.max(-160, Math.min(160, x)));
  }

  function endSwipe(event: PointerEvent<HTMLDivElement>) {
    const swipe = gesture.current;
    if (!swipe || swipe.pointerId !== event.pointerId) return;
    const x = event.clientX - swipe.x;
    const y = event.clientY - swipe.y;
    if (swipe.axis !== "y" && Math.abs(x) >= 56 && Math.abs(x) > Math.abs(y)) {
      file(x < 0 ? "exclude" : "deduct", Math.max(-160, Math.min(160, x)));
    } else {
      clearGesture();
    }
  }

  function cancelSwipe(event: PointerEvent<HTMLDivElement>) {
    if (gesture.current?.pointerId === event.pointerId) clearGesture();
  }

  function review() {
    if (remaining || submitted.current) return;
    submitted.current = true;
    const mistakes = receipts.filter((item, index) => filed[index] !== (item.deductible ? "deduct" : "exclude")).length;
    change({ hp: -8, perf: mistakes ? -2 * mistakes : 16, stress: mistakes ? 4 : 1 });
    if (mistakes) note("bad", `증빙 ${mistakes}장을 잘못 분류했어요.`);
    else note("good", "사업용 증빙을 골라냈어요.");
    note("hard", "영수증마다 사용처를 따져 봤어요.");
    done();
  }

  return (
    <div className="flex flex-col gap-4">
      <style>{`
        @keyframes tax-expense-slide-out {
          to { transform: translateX(var(--tax-expense-direction)); opacity: 0; }
        }
        .tax-expense-exit { animation: tax-expense-slide-out 200ms ease-out both; }
        @media (prefers-reduced-motion: reduce) {
          .tax-expense-exit { visibility: hidden; animation-duration: 1ms; }
          .tax-expense-paper { transform: none !important; }
        }
      `}</style>
      <Panel className="grid gap-3 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold"><ReceiptText aria-hidden size={19} /> 매입 증빙</h2>
          <span aria-hidden="true" className="text-sm font-semibold tabular-nums">{sorted}/{receipts.length}장 분류</span>
        </div>
        <p className="text-sm">증빙을 밀거나 서류함을 눌러 분류해요.</p>
        <p className="sr-only" role="status">
          {sorted}/{receipts.length}장 분류. {receipt ? `${receipt.item}, ${formatWon(receipt.amount)}, ${receipt.proof}` : "모든 증빙을 분류했어요."}
        </p>
        <div className="mx-auto w-full max-w-md">
          <div
            ref={paper}
            role="group"
            aria-label="현재 증빙"
            aria-keyshortcuts="ArrowLeft ArrowRight"
            tabIndex={receipt ? 0 : -1}
            className="relative min-h-38 touch-pan-y select-none rounded-xl pb-2 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
            onPointerDown={startSwipe}
            onPointerMove={moveSwipe}
            onPointerUp={endSwipe}
            onPointerCancel={cancelSwipe}
            onLostPointerCapture={cancelSwipe}
            onKeyDown={(event) => {
              if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
              event.preventDefault();
              if (!event.repeat) file(event.key === "ArrowLeft" ? "exclude" : "deduct");
            }}
          >
            {remaining > 2 && <div aria-hidden="true" className="absolute inset-x-3 bottom-0 top-3 rounded-xl border-2 border-[#1B2559] bg-[#E4D8BB]" />}
            {remaining > 1 && <div aria-hidden="true" className="absolute inset-x-1.5 bottom-1 top-2 rounded-xl border-2 border-[#1B2559] bg-[#F1E7CF]" />}
            {receipt ? (
              <div
                key={receipt.id}
                className={`tax-expense-paper relative cursor-grab active:cursor-grabbing ${offset ? "" : "transition-transform duration-150 motion-reduce:transition-none"}`}
                style={{ transform: `translateX(${offset}px)` }}
              >
                <ReceiptPaper receipt={receipt} />
              </div>
            ) : (
              <div className="grid min-h-36 place-items-center rounded-xl border-2 border-dashed border-[#1B2559]/45 bg-[#F7FAFE] p-3 text-center font-semibold">
                모든 증빙을 분류했어요.
              </div>
            )}
            {exit && (
              <div
                key={exit.index}
                aria-hidden="true"
                className="tax-expense-exit pointer-events-none absolute inset-x-0 top-0"
                style={{ "--tax-expense-direction": exit.folder === "exclude" ? "-120%" : "120%" } as CSSProperties}
                onAnimationEnd={() => setExit((current) => current === exit ? null : current)}
              >
                <div style={{ transform: `translateX(${exit.offset}px)` }}>
                  <ReceiptPaper receipt={receipts[exit.index]} />
                </div>
              </div>
            )}
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {folders.map(({ id, label, Arrow }) => (
              <Btn
                key={id}
                type="button"
                tone={destination === id ? "on" : "plain"}
                aria-label={label}
                aria-describedby={`tax-expense-${id}-count`}
                disabled={!receipt}
                className="flex min-h-18 flex-col items-center justify-center gap-1 !px-2"
                onClick={() => file(id)}
              >
                <span className="flex items-center justify-center gap-1"><Arrow aria-hidden size={18} /> {label}</span>
                <span id={`tax-expense-${id}-count`} className="text-sm tabular-nums">{filed.filter((folder) => folder === id).length}장</span>
              </Btn>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap justify-between gap-3">
          <Btn type="button" disabled={!sorted} className="flex items-center gap-2 !px-3 text-sm" onClick={undo}>
            <Undo2 size={18} aria-hidden /> 마지막 증빙 되돌리기
          </Btn>
          <Btn type="button" tone="primary" disabled={remaining !== 0} onClick={review}>분류 제출</Btn>
        </div>
      </Panel>
    </div>
  );
}
