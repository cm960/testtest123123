import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";

/** 첫 화면의 '내 직업 수첩'. 닫힌 수첩을 누르면 표지가 넘어가며 직업 배지가 나온다. */
export default function Notebook() {
  const all = useJournals();
  const [open, setOpen] = useState(false);
  const [sel, setSel] = useState<string | null>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const stamped = jobs.filter((j) => all[j.id]).length;

  useLayoutEffect(() => {
    if (open) close.current?.focus();
    else if (restoreFocus.current) {
      cover.current?.focus();
      restoreFocus.current = false;
    }
  }, [open]);

  useLayoutEffect(() => {
    const page = paper.current;
    const popover = detail.current;
    const slot = popover?.parentElement;
    if (!page || !popover || !slot) return;

    const place = () => {
      const pageBounds = page.getBoundingClientRect();
      const slotBounds = slot.getBoundingClientRect();
      const width = popover.getBoundingClientRect().width;
      const center = slotBounds.left + slotBounds.width / 2;
      const min = pageBounds.left + 8 + width / 2;
      const max = pageBounds.right - 8 - width / 2;
      const fittedCenter = Math.min(Math.max(center, min), max);
      popover.style.left = `${fittedCenter - slotBounds.left}px`;
    };

    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(page);
    observer.observe(popover);
    return () => observer.disconnect();
  }, [sel]);

  const closeNotebook = () => {
    restoreFocus.current = true;
    setOpen(false);
    setSel(null);
  };

  return (
    <div className="w-full sm:w-[340px]" style={{ perspective: "1200px" }}>
      <div className="relative">
        {/* 펼친 속지 */}
        <div
          ref={paper}
          className={`relative min-h-[232px] rounded-2xl border-2 border-[#1B2559] bg-[#FFFDF5] px-4 py-3 shadow-[4px_4px_0_#1B2559] transition-opacity duration-500 ${open ? "opacity-100 delay-200" : "pointer-events-none opacity-0"}`}
          style={{ backgroundImage: "repeating-linear-gradient(transparent 0 27px, #E6DFC8 27px 28px)" }}
          inert={!open}
        >
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold">직업 배지 {stamped} / {jobs.length}</p>
            <button ref={close} type="button" onClick={closeNotebook} className="rounded-full border-2 border-[#1B2559] bg-white px-2.5 py-0.5 text-xs font-semibold shadow-[2px_2px_0_#1B2559]">
              덮기
            </button>
          </div>
          <ul
            className="mt-3 flex flex-wrap gap-2"
            onPointerLeave={(event) => {
              if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setSel(null);
            }}
            onBlur={(event) => {
              if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setSel(null);
            }}
          >
            {jobs.map((j) => {
              const s = all[j.id];
              const on = sel === j.id;
              const detailId = `notebook-${j.id}-detail`;
              return (
                <li key={j.id} className="relative">
                  <button
                    type="button"
                    aria-label={s ? `${j.name} 최고 등급 ${s.best.grade}, ${s.best.score}점` : `${j.name}, 아직 체험 전`}
                    aria-expanded={on}
                    aria-controls={on ? detailId : undefined}
                    onPointerEnter={(event) => {
                      if (event.pointerType === "mouse") setSel(j.id);
                    }}
                    onFocus={() => setSel(j.id)}
                    onClick={() => setSel(j.id)}
                    className={`grid size-10 place-items-center rounded-full border-2 text-xl transition-transform focus-visible:outline-3 focus-visible:outline-[#3A7BFF] ${
                      s ? "border-[#1B2559] shadow-[2px_2px_0_#1B2559]" : "border-dashed border-[#1B2559]/30 opacity-40 grayscale"
                    } ${on ? "-translate-y-1 scale-110" : ""}`}
                    style={{ background: s ? j.color : "transparent" }}
                  >
                    {j.emoji}
                  </button>
                  {on && (
                    <div ref={detail} id={detailId} className="absolute top-[calc(100%-0.5rem)] left-1/2 z-10 w-max max-w-50 -translate-x-1/2 pt-4 transition-none">
                      <div className="rounded-xl border-2 border-[#1B2559] bg-white px-3 py-2 text-left text-sm shadow-[3px_3px_0_#1B2559]">
                        <p className="font-bold">{j.name}</p>
                        {s ? (
                          <>
                            <p className="text-[#1B2559]/80">{s.best.grade}</p>
                            <p className="font-display text-2xl leading-none text-[#3A7BFF]">{s.best.score}<span className="ml-0.5 text-sm text-[#1B2559]/60">점</span></p>
                            <Link to={`/journal/${j.id}`} className="mt-1 inline-block text-xs font-semibold underline">퇴근 일지</Link>
                          </>
                        ) : (
                          <p className="text-[#1B2559]/60">아직 체험 전</p>
                        )}
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>

        {/* 표지 */}
        <button
          ref={cover}
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-label="내 직업 수첩 펼치기"
          inert={open}
          className={`absolute inset-0 flex flex-col justify-between rounded-2xl border-2 border-[#1B2559] bg-[#3A7BFF] p-5 text-left text-white shadow-[4px_4px_0_#1B2559] transition-transform duration-700 ease-in-out focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559] ${open ? "pointer-events-none" : "hover:-translate-y-0.5"}`}
          style={{ transformOrigin: "left center", transform: open ? "rotateY(-150deg)" : "rotateY(0deg)", backfaceVisibility: "hidden", transformStyle: "preserve-3d" }}
        >
          <span className="absolute inset-y-3 left-3 w-1.5 rounded-full bg-white/30" aria-hidden />
          <span className="absolute right-4 top-4 rounded-full border-2 border-white/60 px-2 py-0.5 text-xs font-semibold">{stamped} / {jobs.length}</span>
          <span className="pl-4">
            <span className="block font-display text-3xl leading-tight">내 직업 수첩</span>
            <span className="mt-1 block text-xs font-semibold text-white/75">체험한 직업의 배지와 최고 기록</span>
          </span>
          <span className="pl-4 text-sm font-semibold text-white/85">눌러서 펼치기 →</span>
        </button>
      </div>
    </div>
  );
}
