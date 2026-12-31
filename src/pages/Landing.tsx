import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { jobs } from "../games/jobs";

/* 대문 화면. 하루(새벽→밤) 하늘 위에 직업 스티커가 떠 있고, 버튼 하나로 직업 고르기(/jobs)로 간다. */

// 스티커 자리(%)와 기울기. 왼쪽 위부터 시계 방향으로 흩어 놓고 가운데는 비워 글이 들어갈 자리를 만든다.
const SPOTS: [number, number, number][] = [
  [6, 14, -12], [20, 6, 8], [36, 12, -6], [58, 7, 10], [76, 13, -8], [91, 9, 6],
  [94, 42, -10], [90, 74, 8], [74, 86, -6], [54, 90, 9], [34, 87, -9], [14, 82, 7],
  [4, 56, -7], [8, 34, 10], [86, 28, 5],
];

export default function Landing() {
  const listRef = useRef<HTMLUListElement>(null);
  const [wink, setWink] = useState(false);
  const winkTimer = useRef(0);
  const doWink = () => {
    window.clearTimeout(winkTimer.current);
    setWink(true);
    winkTimer.current = window.setTimeout(() => setWink(false), 700);
  };
  const [awake, setAwake] = useState(false);
  const awakeTimer = useRef(0);
  const wakeUp = () => {
    window.clearTimeout(awakeTimer.current);
    setAwake(true);
    awakeTimer.current = window.setTimeout(() => setAwake(false), 1400);
  };
  useEffect(() => () => {
    window.clearTimeout(winkTimer.current);
    window.clearTimeout(awakeTimer.current);
  }, []);

  // 배지를 끌어 옮기기. 놓는 순간의 속도만큼 미끄러지다 서서히 멈추고, 가장자리에선 살짝 튕긴다.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    type Drag = { el: HTMLElement; id: number; ox: number; oy: number; px: number; py: number; pt: number; vx: number; vy: number };
    let drag: Drag | null = null;
    const sliding = new Map<HTMLElement, number>();
    const pos = (el: HTMLElement) => [parseFloat(el.style.left), parseFloat(el.style.top)] as const;
    const put = (el: HTMLElement, x: number, y: number) => {
      el.style.left = `${x}%`;
      el.style.top = `${y}%`;
    };
    const slide = (el: HTMLElement, vx: number, vy: number) => {
      cancelAnimationFrame(sliding.get(el) ?? 0);
      let [x, y] = pos(el);
      let last = performance.now();
      const step = (now: number) => {
        const dt = Math.min((now - last) / 1000, 0.05);
        last = now;
        x += vx * dt;
        y += vy * dt;
        if (x < 2) { x = 2; vx = -vx * 0.55; }
        if (x > 98) { x = 98; vx = -vx * 0.55; }
        if (y < 2) { y = 2; vy = -vy * 0.55; }
        if (y > 98) { y = 98; vy = -vy * 0.55; }
        const k = Math.exp(-2.2 * dt);
        vx *= k;
        vy *= k;
        put(el, x, y);
        if (Math.hypot(vx, vy) > 0.6) sliding.set(el, requestAnimationFrame(step));
        else sliding.delete(el);
      };
      sliding.set(el, requestAnimationFrame(step));
    };
    const onDown = (e: PointerEvent) => {
      const el = (e.target as HTMLElement).closest<HTMLElement>("li[data-sticker]");
      if (!el) return;
      cancelAnimationFrame(sliding.get(el) ?? 0);
      sliding.delete(el);
      const r = el.getBoundingClientRect();
      drag = { el, id: e.pointerId, ox: e.clientX - (r.left + r.width / 2), oy: e.clientY - (r.top + r.height / 2), px: e.clientX, py: e.clientY, pt: e.timeStamp, vx: 0, vy: 0 };
      el.setPointerCapture(e.pointerId);
      el.classList.add("landing-dragging");
      e.preventDefault();
    };
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      const box = list.getBoundingClientRect();
      const x = ((e.clientX - drag.ox - box.left) / box.width) * 100;
      const y = ((e.clientY - drag.oy - box.top) / box.height) * 100;
      put(drag.el, Math.max(2, Math.min(98, x)), Math.max(2, Math.min(98, y)));
      const dt = (e.timeStamp - drag.pt) / 1000;
      if (dt > 0) {
        const vx = ((e.clientX - drag.px) / box.width) * 100 / dt;
        const vy = ((e.clientY - drag.py) / box.height) * 100 / dt;
        drag.vx = drag.vx * 0.4 + vx * 0.6;
        drag.vy = drag.vy * 0.4 + vy * 0.6;
      }
      drag.px = e.clientX;
      drag.py = e.clientY;
      drag.pt = e.timeStamp;
    };
    const onUp = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return;
      drag.el.classList.remove("landing-dragging");
      const still = e.timeStamp - drag.pt > 80;
      if (!still) {
        const cap = 110;
        const v = Math.hypot(drag.vx, drag.vy);
        const k = v > cap ? cap / v : 1;
        slide(drag.el, drag.vx * k * 0.5, drag.vy * k * 0.5);
      }
      drag = null;
    };
    list.addEventListener("pointerdown", onDown);
    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerup", onUp);
    list.addEventListener("pointercancel", onUp);
    return () => {
      list.removeEventListener("pointerdown", onDown);
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerup", onUp);
      list.removeEventListener("pointercancel", onUp);
      sliding.forEach((id) => cancelAnimationFrame(id));
    };
  }, []);

  return (
    <main
      className="relative min-h-dvh overflow-hidden text-[#1B2559]"
      style={{
        wordBreak: "keep-all",
        background: "linear-gradient(135deg,#FFD9A0 0%,#FFEFC4 16%,#BFE0FF 40%,#7FB2FF 64%,#5A5BD8 86%,#1B2559 100%)",
      }}
    >
      {/* 해: 마우스를 올리면 웃고, 누르면 윙크 */}
      <div
        aria-hidden
        onPointerDown={doWink}
        className={`landing-sun absolute z-[1] -left-16 -top-16 size-64 cursor-pointer select-none rounded-full bg-[#FFC93C] shadow-[0_0_0_28px_rgba(255,201,60,.25),0_0_0_64px_rgba(255,201,60,.12)] sm:size-80 ${wink ? "landing-wink" : ""}`}
      >
        <svg viewBox="0 0 100 100" className="landing-face absolute inset-0 size-full transition-opacity duration-200">
          {/* 왼눈: 윙크하면 감김 */}
          {wink ? (
            <path d="M52 56 q6 -6 12 0" fill="none" stroke="#1B2559" strokeWidth="4" strokeLinecap="round" />
          ) : (
            <circle cx="58" cy="55" r="3.6" fill="#1B2559" />
          )}
          {/* 오른눈 */}
          <circle cx="78" cy="55" r="3.6" fill="#1B2559" />
          {/* 볼 */}
          <circle cx="52" cy="66" r="4" fill="#FF8A5B" opacity=".55" />
          <circle cx="86" cy="66" r="4" fill="#FF8A5B" opacity=".55" />
          {/* 입 */}
          <path d={wink ? "M58 70 q10 12 20 0" : "M60 69 q8 8 16 0"} fill="none" stroke="#1B2559" strokeWidth="4" strokeLinecap="round" />
        </svg>
      </div>
      {/* 달: 마우스를 올리면 자는 얼굴, 누르면 깨어남 */}
      <div
        aria-hidden
        onPointerDown={wakeUp}
        className={`landing-moon absolute z-[1] -bottom-12 -right-12 size-44 cursor-pointer select-none rounded-full bg-[#F3F6FF] shadow-[0_0_0_22px_rgba(255,255,255,.12)] sm:size-56 ${awake ? "landing-awake" : ""}`}
      >
        <svg viewBox="0 0 100 100" className="landing-face absolute inset-0 size-full transition-opacity duration-200">
          {awake ? (
            <>
              <circle cx="30" cy="36" r="5" fill="#1B2559" />
              <circle cx="52" cy="36" r="5" fill="#1B2559" />
              <circle cx="31.5" cy="34.5" r="1.6" fill="#fff" />
              <circle cx="53.5" cy="34.5" r="1.6" fill="#fff" />
              <ellipse cx="41" cy="52" rx="5" ry="6.5" fill="#1B2559" />
            </>
          ) : (
            <>
              <path d="M24 37 q6 5 12 0" fill="none" stroke="#1B2559" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M46 37 q6 5 12 0" fill="none" stroke="#1B2559" strokeWidth="3.5" strokeLinecap="round" />
              <path d="M37 50 q4 3 8 0" fill="none" stroke="#1B2559" strokeWidth="3" strokeLinecap="round" />
              <text x="62" y="26" fontSize="11" fontWeight="800" fill="#1B2559" className="landing-zz" style={{ animationDelay: "0s" }}>z</text>
              <text x="72" y="16" fontSize="14" fontWeight="800" fill="#1B2559" className="landing-zz" style={{ animationDelay: "0.6s" }}>z</text>
            </>
          )}
          <circle cx="22" cy="48" r="3.5" fill="#FFB1C8" opacity=".6" />
          <circle cx="60" cy="48" r="3.5" fill="#FFB1C8" opacity=".6" />
        </svg>
      </div>

      {/* 직업 스티커 */}
      <ul ref={listRef} aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {jobs.map((j, i) => {
          const [x, y, r] = SPOTS[i % SPOTS.length];
          return (
            <li
              key={j.id}
              data-sticker
              className="landing-sticker pointer-events-auto absolute size-16 cursor-grab touch-none select-none lg:size-20"
              style={{ left: `${x}%`, top: `${y}%`, translate: "-50% -50%", animationDelay: `-${(i % 7) * 0.7}s` }}
            >
              <span
                className="grid size-full place-items-center rounded-full border-2 border-[#1B2559] text-3xl shadow-[3px_3px_0_#1B2559] lg:text-4xl"
                style={{ background: j.color, rotate: `${r}deg` }}
              >
                {j.emoji}
              </span>
            </li>
          );
        })}
      </ul>

      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <p className="rounded-full border-2 border-[#1B2559] bg-white px-4 py-1.5 text-sm font-bold shadow-[2px_2px_0_#1B2559]">
          여러 직업의 하루
        </p>
        <h1 className="mt-6 font-display text-[clamp(3rem,10vw,6.5rem)] leading-[1.02] tracking-[-0.02em] drop-shadow-[0_4px_0_rgba(255,255,255,.6)]">
          직업 체험
          <br />
          놀이터
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-[#1B2559]/85 sm:text-xl">
          원하는 직업을 선택하여 출근부터 퇴근까지 하루를 직접 경험해 보고, 퇴근 일지를 통해 나와 맞는지 알아봐요.
        </p>

        <Link
          to="/jobs"
          className="mt-10 inline-flex items-center gap-3 rounded-full border-[3px] border-[#1B2559] bg-[#3A7BFF] px-9 py-4 font-display text-2xl text-white shadow-[6px_6px_0_#1B2559] transition-[translate,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#1B2559] active:translate-y-1 active:shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-3xl"
        >
          직업 체험하러 가기
          <span aria-hidden className="text-xl sm:text-2xl">→</span>
        </Link>

        <p className="mt-6 text-sm font-semibold text-[#1B2559]/70">
          간단한 미니게임으로 직업 알아보기
        </p>

        {/* 휴대폰에선 스티커 대신 아래에 한 줄 */}
        <ul aria-hidden className="mt-10 flex flex-wrap justify-center gap-2 sm:hidden">
          {jobs.map((j) => (
            <li key={j.id} className="grid size-11 place-items-center rounded-full border-2 border-[#1B2559] text-xl shadow-[2px_2px_0_#1B2559]" style={{ background: j.color }}>
              {j.emoji}
            </li>
          ))}
        </ul>
      </div>

    </main>
  );
}
