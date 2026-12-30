import { useEffect, useRef, useState, type FormEvent, type PointerEvent } from "react";
import { createPortal } from "react-dom";
import { shuffle, type StageProps } from "../types";
import { Btn, Panel } from "../ui";
import { getTaxCase } from "./data";
import { cancelNativeTouchMove } from "./touch";

const fields = [
  { key: "add", label: "더할 항목", sign: "+" },
  { key: "subtract", label: "뺄 항목", sign: "−" },
] as const;

type Field = typeof fields[number]["key"];
type Item = "outputVat" | "inputVat" | "gross" | "deposit";

function slotAt(x: number, y: number) {
  const slot = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-tax-formula-slot]");
  const key = slot?.dataset.taxFormulaSlot;
  return key === "add" || key === "subtract" ? key : null;
}

export default function Calculation({ mem, change, note, done }: StageProps) {
  const { channel } = getTaxCase(mem);
  const labels: Record<Item, string> = {
    outputVat: "매출세액",
    inputVat: "공제할 매입세액",
    gross: "부가세 포함 매출",
    deposit: `${channel} 입금액`,
  };
  const [options] = useState(() => shuffle<Item>(["outputVat", "inputVat", "gross", "deposit"]));
  const [placed, setPlaced] = useState<Record<Field, Item | null>>({ add: null, subtract: null });
  const [held, setHeld] = useState<Item | null>(null);
  const [drag, setDrag] = useState<{ item: Item; x: number; y: number; slot: Field | null } | null>(null);
  const pointer = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const skipClick = useRef(false);
  const cards = useRef<HTMLDivElement>(null);
  const ready = Boolean(placed.add && placed.subtract);

  useEffect(() => {
    if (cards.current) return cancelNativeTouchMove(cards.current, () => Boolean(pointer.current?.moved));
  }, []);

  function place(key: Field, item: Item | null) {
    setPlaced((current) => ({ ...current, [key]: item }));
    setHeld(null);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    const { pointerId, clientX, clientY } = event;
    event.currentTarget.setPointerCapture(pointerId);
    pointer.current = { id: pointerId, x: clientX, y: clientY, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>, item: Item) {
    const origin = pointer.current;
    if (!origin || origin.id !== event.pointerId) return;
    const { clientX: x, clientY: y } = event;
    if (!origin.moved) {
      if (Math.hypot(x - origin.x, y - origin.y) < 8) return;
      origin.moved = true;
      skipClick.current = true;
      setHeld(null);
    }
    setDrag({ item, x, y, slot: slotAt(x, y) });
  }

  function cancelDrag(event: PointerEvent<HTMLButtonElement>) {
    if (pointer.current?.id !== event.pointerId) return;
    pointer.current = null;
    setDrag(null);
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>, item: Item) {
    if (pointer.current?.id !== event.pointerId) return;
    if (pointer.current.moved) {
      const key = slotAt(event.clientX, event.clientY);
      if (key) place(key, item);
    }
    cancelDrag(event);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!ready) return;
    const correct = placed.add === "outputVat" && placed.subtract === "inputVat";
    change({ perf: correct ? 15 : -8, hp: -6, stress: correct ? -2 : 5 });
    if (correct) note("good", "납부세액에 필요한 항목을 골랐어요.");
    else note("bad", "납부세액 계산 항목을 잘못 골랐어요.");
    done();
  }

  return (
    <Panel>
      <form
        className="grid gap-4"
        onSubmit={submit}
        onPointerDownCapture={(event) => {
          if (event.isPrimary) skipClick.current = false;
        }}
        onClickCapture={(event) => {
          // Ignore clicks synthesized from a drag gesture.
          if (event.detail > 0 && skipClick.current) {
            event.preventDefault();
            event.stopPropagation();
          }
        }}
      >
        <div>
          <p className="font-bold">납부세액 계산식</p>
          <p className="text-sm">카드를 끌거나 눌러 계산식에 놓아요.</p>
        </div>
        <div className="grid grid-cols-2 gap-2 rounded-2xl border-2 border-[#1B2559] bg-[#F7FAFE] p-2 sm:gap-3 sm:p-3" role="group" aria-label="납부세액 계산식">
          {fields.map(({ key, label, sign }) => {
            const item = placed[key];
            const highlighted = held || drag?.slot === key;
            const appearance = highlighted ? "border-[#3A7BFF] bg-[#E8F0FF]"
              : item ? "border-[#1B2559] bg-white" : "border-[#1B2559]/45";
            return (
              <button
                key={key}
                type="button"
                data-tax-formula-slot={key}
                aria-label={item ? `${label}, ${labels[item]}` : label}
                onClick={() => place(key, held)}
                className={`grid min-h-20 min-w-0 content-center gap-1 rounded-xl border-2 px-1.5 py-2 text-center focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF] ${item ? "border-solid shadow-[2px_2px_0_#1B2559]" : "border-dashed"} ${appearance}`}
              >
                <span className="text-sm font-bold"><span aria-hidden>{sign} </span>{label}</span>
                <span className={item ? "text-sm font-semibold" : "text-xs text-[#52607B]"}>
                  {item ? labels[item] : "카드 놓기"}
                </span>
              </button>
            );
          })}
        </div>
        <div ref={cards} className="grid grid-cols-2 gap-2" role="group" aria-label="계산 항목 카드">
          {options.map((item) => {
            const inFormula = placed.add === item || placed.subtract === item;
            return (
              <div key={item} className="relative grid min-h-12 min-w-0">
                {inFormula && <div aria-hidden className="absolute inset-0 rounded-2xl border-2 border-dashed border-[#1B2559]/20" />}
                <Btn
                  type="button"
                  tone={held === item ? "on" : "plain"}
                  aria-pressed={held === item}
                  disabled={inFormula}
                  onPointerDown={startDrag}
                  onPointerMove={(event) => moveDrag(event, item)}
                  onPointerUp={(event) => endDrag(event, item)}
                  onPointerCancel={cancelDrag}
                  onLostPointerCapture={cancelDrag}
                  onClick={() => setHeld((current) => current === item ? null : item)}
                  className={`touch-none cursor-grab select-none px-1.5 py-2 text-sm active:cursor-grabbing ${inFormula ? "invisible" : drag?.item === item ? "opacity-40" : ""}`}
                >
                  {labels[item]}
                </Btn>
              </div>
            );
          })}
        </div>
        <Btn type="submit" tone="primary" className="justify-self-end" disabled={!ready}>계산 항목 제출</Btn>
      </form>
      {drag && createPortal(
        <div
          aria-hidden
          className="pointer-events-none fixed z-50 -translate-1/2 whitespace-nowrap rounded-2xl border-2 border-[#1B2559] bg-white px-3 py-2 text-sm font-semibold text-[#1B2559] shadow-[3px_3px_0_#1B2559]"
          style={{ left: drag.x, top: drag.y }}
        >
          {labels[drag.item]}
        </div>,
        document.body,
      )}
    </Panel>
  );
}
