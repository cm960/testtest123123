import { useEffect, useRef } from "react";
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

  // 스티커마다 제 방향으로 천천히 떠가고, 화면 밖으로 나가면 반대편에서 다시 들어온다.
  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const els = Array.from(list.children) as HTMLElement[];
    const bodies = els.map((el, i) => {
      const [x, y] = SPOTS[i % SPOTS.length];
      const a = (i * 137.5 * Math.PI) / 180;
      const v = 0.9 + (i % 3) * 0.35; // %/초
      return { el, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.7 };
    });
    let last = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      for (const b of bodies) {
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.x > 106) b.x = -6;
        if (b.x < -6) b.x = 106;
        if (b.y > 108) b.y = -8;
        if (b.y < -8) b.y = 108;
        b.el.style.left = `${b.x}%`;
        b.el.style.top = `${b.y}%`;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <main
      className="relative min-h-dvh overflow-hidden text-[#1B2559]"
      style={{
        wordBreak: "keep-all",
        background: "linear-gradient(135deg,#FFD9A0 0%,#FFEFC4 16%,#BFE0FF 40%,#7FB2FF 64%,#5A5BD8 86%,#1B2559 100%)",
      }}
    >
      {/* 해 */}
      <div aria-hidden className="landing-sun absolute -left-16 -top-16 size-64 rounded-full bg-[#FFC93C] shadow-[0_0_0_28px_rgba(255,201,60,.25),0_0_0_64px_rgba(255,201,60,.12)] sm:size-80" />
      {/* 달 */}
      <div aria-hidden className="absolute -bottom-12 -right-12 size-44 rounded-full bg-[#F3F6FF] shadow-[0_0_0_22px_rgba(255,255,255,.12)] sm:size-56" />

      {/* 직업 스티커 */}
      <ul ref={listRef} aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {jobs.map((j, i) => {
          const [x, y, r] = SPOTS[i % SPOTS.length];
          return (
            <li
              key={j.id}
              className="absolute grid will-change-[left,top] size-16 place-items-center rounded-full border-2 border-[#1B2559] text-3xl shadow-[3px_3px_0_#1B2559] lg:size-20 lg:text-4xl"
              style={{ left: `${x}%`, top: `${y}%`, background: j.color, rotate: `${r}deg`, translate: "-50% -50%" }}
            >
              {j.emoji}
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
