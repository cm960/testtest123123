import { useRef, useState, type PointerEvent } from "react";
import { clamp, pick, type StageProps } from "../types";
import { Btn, Panel } from "../ui";

type Point = { x: number; y: number };
type Mark = Point & { id: string; pair: number; side: "top" | "bottom" };
type Thread = [Mark, Mark];

// The line segments and the board share a 2:1 aspect ratio.
function Segment({ from, to, className }: { from: Point; to: Point; className: string }) {
  const dx = to.x - from.x;
  const dy = (to.y - from.y) / 2;

  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute origin-left rounded-full ${className}`}
      style={{
        left: `${from.x}%`,
        top: `${from.y}%`,
        width: `${Math.hypot(dx, dy)}%`,
        transform: `translateY(-50%) rotate(${Math.atan2(dy, dx)}rad)`,
      }}
    />
  );
}

const contours = [
  [46, 40, 46, 55],
  [51, 59, 56, 43],
  [57, 52, 42, 47],
];

function createModel() {
  const center = pick(contours).map((y, pair) => ({ x: 18 + pair * 21, y }));
  const marks = center.flatMap(({ x, y }, pair): Mark[] => {
    const tilt = pair % 2 === 0 ? 2 : -2;
    return [
      { x: x - tilt, y: y - 23, side: "top", id: `top-${pair}`, pair },
      { x: x + tilt, y: y + 23, side: "bottom", id: `bottom-${pair}`, pair },
    ];
  });
  return { center, marks };
}

export function Suture({ change, note, done }: StageProps) {
  const [{ center, marks }] = useState(createModel);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [selected, setSelected] = useState<Mark | null>(null);
  const [preview, setPreview] = useState<{ start: Mark; end: Point } | null>(null);
  const board = useRef<HTMLDivElement>(null);
  const gesture = useRef<{ mark: Mark; pointerId: number; x: number; y: number; moved: boolean } | null>(null);
  const submitted = useRef(false);
  const used = new Set(threads.flatMap((thread) => thread.map((mark) => mark.id)));

  function connect(first: Mark, second: Mark) {
    if (first.side === second.side || used.has(first.id) || used.has(second.id)) return;
    setThreads((prev) => [...prev, [first, second]]);
    setSelected(null);
  }

  function choose(mark: Mark) {
    if (selected && selected.side !== mark.side) connect(selected, mark);
    else setSelected(selected?.id === mark.id ? null : mark);
  }

  function startDrag(event: PointerEvent<HTMLButtonElement>, mark: Mark) {
    if (event.button !== 0 || !event.isPrimary) return;
    gesture.current = { mark, pointerId: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function moveDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    const rect = board.current?.getBoundingClientRect();
    if (!active || active.pointerId !== event.pointerId || !rect) return;
    if (!active.moved && Math.hypot(event.clientX - active.x, event.clientY - active.y) < 7) return;

    active.moved = true;
    setPreview({
      start: active.mark,
      end: {
        x: clamp((event.clientX - rect.left) * 100 / rect.width),
        y: clamp((event.clientY - rect.top) * 100 / rect.height),
      },
    });
  }

  function endDrag(event: PointerEvent<HTMLButtonElement>) {
    const active = gesture.current;
    if (!active || active.pointerId !== event.pointerId) return;
    gesture.current = null;
    setPreview(null);
    if (!active.moved) {
      choose(active.mark);
      return;
    }

    const target = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLButtonElement>("button[data-mark]");
    const mark = marks.find(({ id }) => id === target?.dataset.mark);
    if (mark && !target?.disabled) connect(active.mark, mark);
  }

  function cancelDrag(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.pointerId !== event.pointerId) return;
    gesture.current = null;
    setPreview(null);
  }

  function finish() {
    if (threads.length !== center.length || submitted.current) return;
    submitted.current = true;
    const aligned = threads.filter(([first, second]) => first.pair === second.pair).length;
    const complete = aligned === center.length;
    change({ perf: complete ? 16 : -8, hp: -8, stress: complete ? -2 : 5 });
    note(complete ? "good" : "bad", complete ? "모형의 표시를 모두 맞춰 이었어요." : "모형에서 실이 서로 엇갈렸어요.");
    done();
  }

  return (
    <div className="space-y-4">
      <Panel>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <h3 className="font-display text-xl">봉합 연습 모형</h3>
          <p className="text-sm font-semibold tabular-nums" aria-live="polite">이은 실 {threads.length}/{center.length}</p>
        </div>
        <p className="mb-3 text-sm text-[#465585]">서로 마주 보는 점을 끌어 잇거나 차례로 누르세요.</p>
        <div className="rounded-2xl border-2 border-[#1B2559] bg-[#E3F7EC]">
          <div ref={board} className="relative mx-auto aspect-[2/1] max-w-xl select-none">
            <div aria-hidden="true" className="absolute inset-[8%] rounded-full border-2 border-[#B1B6D0] bg-[#FFF5EF]" />
            {center.slice(1).map((point, i) => (
              <Segment key={point.x} from={center[i]} to={point} className="h-2 bg-[#D48796]" />
            ))}
            {threads.map(([from, to]) => (
              <Segment key={from.id} from={from} to={to} className="h-1 bg-[#1B2559]" />
            ))}
            {preview && <Segment from={preview.start} to={preview.end} className="h-1 bg-[#3A7BFF]" />}
            {marks.map((mark) => (
              <button
                key={mark.id}
                type="button"
                data-mark={mark.id}
                aria-label={`${mark.side === "top" ? "위" : "아래"} ${mark.pair + 1}번 점`}
                aria-pressed={selected?.id === mark.id}
                disabled={used.has(mark.id)}
                onClick={(event) => { if (event.detail === 0) choose(mark); }}
                onPointerDown={(event) => startDrag(event, mark)}
                onPointerMove={moveDrag}
                onPointerUp={endDrag}
                onPointerCancel={cancelDrag}
                onLostPointerCapture={cancelDrag}
                style={{ left: `${mark.x}%`, top: `${mark.y}%` }}
                className="group absolute z-10 grid size-11 -translate-x-1/2 -translate-y-1/2 touch-none cursor-grab place-items-center rounded-full outline-offset-[-3px] focus-visible:outline-3 focus-visible:outline-[#1B2559] active:cursor-grabbing disabled:cursor-default"
              >
                <span className="pointer-events-none size-5 rounded-full border-2 border-[#1B2559] bg-white shadow-[0_0_0_2px_#B5CCFF] group-hover:bg-[#DCEBFF] group-aria-pressed:bg-[#3A7BFF] group-disabled:size-3 group-disabled:bg-[#1B2559] group-disabled:shadow-none" />
              </button>
            ))}
          </div>
        </div>
      </Panel>
      <div className="flex flex-wrap justify-end gap-3">
        <Btn type="button" disabled={threads.length === 0} onClick={() => { setThreads((prev) => prev.slice(0, -1)); setSelected(null); }}>
          마지막 실 풀기
        </Btn>
        <Btn type="button" tone="primary" disabled={threads.length !== center.length} onClick={finish}>
          봉합 마치기
        </Btn>
      </div>
    </div>
  );
}
