import type React from "react";
import { useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";

/** 첫 화면의 '내 직업 수첩'. 닫힌 수첩을 누르면 표지가 넘어가며 직업 배지가 나온다. */
export default function Notebook() {
  const all = useJournals();
  const [open, setOpen] = useState(false);
  const openedAt = useRef(0);
  const [sel, setSel] = useState<string | null>(null);
  const cover = useRef<HTMLButtonElement>(null);
  const close = useRef<HTMLButtonElement>(null);
  const paper = useRef<HTMLDivElement>(null);
  const detail = useRef<HTMLDivElement>(null);
  const restoreFocus = useRef(false);
  const stamped = jobs.filter((j) => all[j.id]).length;
  /** 도장을 다 모으면 수첩이 금빛으로 빛난다 */
  const full = stamped === jobs.length;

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

  const badge = (j: (typeof jobs)[number]) => {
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
            if (event.pointerType === "mouse" && performance.now() - openedAt.current > 900) setSel(j.id);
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
  };
  const listProps = {
    onPointerLeave: (event: React.PointerEvent<HTMLUListElement>) => {
      if (event.pointerType === "mouse" && !event.currentTarget.contains(document.activeElement)) setSel(null);
    },
    onBlur: (event: React.FocusEvent<HTMLUListElement>) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget as Node)) setSel(null);
    },
  };
  const half = Math.ceil(jobs.length / 2);
  const FLIP = "transform 800ms cubic-bezier(.4,0,.2,1)";
  const ruled = { backgroundImage: "repeating-linear-gradient(transparent 0 27px, #E6DFC8 27px 28px)" };

  return (
    <div className="w-full sm:w-[340px]" style={{ perspective: "1400px" }}>
      {/* 닫혀 있을 땐 오른쪽 절반에 표지만. 펼치면 표지가 왼쪽으로 넘어가며 두 쪽이 다 보인다. */}
      <div className="relative min-h-[232px]">
        {/* 펼친 두 쪽 */}
        <div
          ref={paper}
          className={`absolute inset-0 grid grid-cols-2 rounded-2xl ${open ? "" : "pointer-events-none"} ${full && open ? "notebook-glow" : ""}`}
          inert={!open}
        >
          <div className={`relative rounded-l-2xl transition-opacity ${open ? "opacity-100 duration-200 delay-600" : "opacity-0 duration-150"} border-2 border-r-0 border-[#1B2559] bg-[#FFFDF5] px-3 py-3 shadow-[0_4px_0_#1B2559]`} style={ruled}>
            <p className="text-sm font-semibold">직업 배지 {stamped} / {jobs.length}</p>
            <ul className="mt-3 flex flex-wrap gap-2" {...listProps}>
              {jobs.slice(0, half).map(badge)}
            </ul>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-4 bg-[linear-gradient(90deg,transparent,rgba(27,37,89,.14))]" />
          </div>
          <div className={`relative rounded-r-2xl transition-opacity ${open ? "opacity-100 duration-200" : "opacity-0 duration-300 delay-300"} border-2 border-[#1B2559] bg-[#FFFDF5] px-3 py-3 shadow-[4px_4px_0_#1B2559]`} style={ruled}>
            <div className="flex justify-end">
              <button ref={close} type="button" onClick={closeNotebook} className="rounded-full border-2 border-[#1B2559] bg-white px-2.5 py-0.5 text-xs font-semibold shadow-[2px_2px_0_#1B2559]">
                덮기
              </button>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2" {...listProps}>
              {jobs.slice(half).map(badge)}
            </ul>
            <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-4 bg-[linear-gradient(270deg,transparent,rgba(27,37,89,.14))]" />
          </div>
        </div>

        {/* 표지: 오른쪽 절반 크기, 왼쪽 가장자리(책등)를 축으로 넘어간다. 앞면은 파란 표지, 뒷면은 속지 */}
        {/* 앞면: 오른쪽 절반에서 책등(왼쪽 가장자리)을 축으로 넘어간다 */}
        <button
          ref={cover}
          type="button"
          onClick={() => { openedAt.current = performance.now(); setOpen(true); }}
          aria-expanded={open}
          aria-label="내 직업 수첩 펼치기"
          inert={open}
          className={`absolute inset-y-0 right-0 flex w-1/2 flex-col justify-between rounded-2xl border-2 border-[#1B2559] p-4 text-left shadow-[4px_4px_0_#1B2559] ${full ? "notebook-glow bg-[#FFC93C] text-[#1B2559]" : "bg-[#3A7BFF] text-white"} focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559] ${open ? "pointer-events-none" : ""}`}
          style={{ transformOrigin: "left center", transform: open ? "rotateY(-180deg)" : "rotateY(0deg)", transition: FLIP, backfaceVisibility: "hidden" }}
        >
          {full && (
            <span className="pointer-events-none absolute inset-0 overflow-hidden rounded-[14px]" aria-hidden>
              <span className="notebook-shine absolute inset-y-0 left-0 w-1/3 bg-[linear-gradient(90deg,transparent,rgba(255,255,255,.75),transparent)]" />
            </span>
          )}
          <span className={`absolute inset-y-3 left-2.5 w-1.5 rounded-full ${full ? "bg-[#1B2559]/25" : "bg-white/30"}`} aria-hidden />
          <span className={`absolute right-3 top-3 rounded-full border-2 px-2 py-0.5 text-xs font-semibold ${full ? "border-[#1B2559] bg-white" : "border-white/60"}`}>{stamped} / {jobs.length}</span>
          <span className="pl-3 pt-7">
            <span className="block font-display text-2xl leading-tight">내 직업<br />수첩</span>
            <span className={`mt-1 block text-xs font-semibold ${full ? "" : "text-white/75"}`}>{full ? "배지를 모두 모았어요" : "배지와 최고 기록"}</span>
          </span>
          <span className={`pl-3 text-sm font-semibold ${full ? "" : "text-white/85"}`}>눌러서 펼치기 →</span>
        </button>
        {/* 뒷면: 왼쪽 절반 자리에서 같은 축으로 함께 돌아 내려앉은 뒤 사라진다 */}
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-0 w-1/2 rounded-l-2xl border-2 border-r-0 border-[#1B2559] bg-[#FFFDF5]"
          style={{
            ...ruled,
            transformOrigin: "right center",
            transform: open ? "rotateY(0deg)" : "rotateY(180deg)",
            opacity: open ? 0 : 1,
            transition: open ? `${FLIP}, opacity 200ms linear 650ms` : `${FLIP}, opacity 1ms linear`,
            backfaceVisibility: "hidden",
          }}
        />
      </div>
    </div>
  );
}
