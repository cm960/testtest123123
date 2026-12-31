import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";

/* 대문 화면. 하루(새벽→밤) 하늘 위에 직업 스티커가 떠 있고, 버튼 하나로 직업 고르기(/jobs)로 간다. */

// 스티커 자리(%)와 기울기. 왼쪽 위부터 시계 방향으로 흩어 놓고 가운데는 비워 글이 들어갈 자리를 만든다.
const SPOTS: [number, number, number][] = [
  [6, 14, -12], [20, 6, 8], [36, 12, -6], [58, 7, 10], [76, 13, -8], [91, 9, 6],
  [94, 42, -10], [90, 74, 8], [74, 86, -6], [54, 90, 9], [34, 87, -9], [14, 82, 7],
  [4, 56, -7], [8, 34, 10], [86, 28, 5],
];

export default function Landing() {
  const all = useJournals();
  const done = jobs.filter((j) => all[j.id]).length;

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
      <ul aria-hidden className="pointer-events-none absolute inset-0 hidden sm:block">
        {jobs.map((j, i) => {
          const [x, y, r] = SPOTS[i % SPOTS.length];
          return (
            <li
              key={j.id}
              className="landing-sticker absolute grid size-16 place-items-center rounded-full border-2 border-[#1B2559] text-3xl shadow-[3px_3px_0_#1B2559] lg:size-20 lg:text-4xl"
              style={{ left: `${x}%`, top: `${y}%`, background: j.color, rotate: `${r}deg`, animationDelay: `${(i % 5) * 0.4}s`, translate: "-50% -50%" }}
            >
              {j.emoji}
            </li>
          );
        })}
      </ul>

      <div className="relative mx-auto flex min-h-dvh max-w-3xl flex-col items-center justify-center px-6 py-16 text-center">
        <p className="rounded-full border-2 border-[#1B2559] bg-white px-4 py-1.5 text-sm font-bold shadow-[2px_2px_0_#1B2559]">
          직업 {jobs.length}개의 하루
        </p>
        <h1 className="mt-6 font-display text-[clamp(3rem,10vw,6.5rem)] leading-[1.02] tracking-[-0.02em] drop-shadow-[0_4px_0_rgba(255,255,255,.6)]">
          직업 체험
          <br />
          놀이터
        </h1>
        <p className="mt-6 max-w-md text-lg leading-relaxed text-[#1B2559]/85 sm:text-xl">
          바리스타, 소방관, 의사, 조종사… 출근부터 퇴근까지 하루를 직접 살아 보고, 퇴근 일지로 나와 맞는지 알아봐요.
        </p>

        <Link
          to="/jobs"
          className="mt-10 inline-flex items-center gap-3 rounded-full border-[3px] border-[#1B2559] bg-[#3A7BFF] px-9 py-4 font-display text-2xl text-white shadow-[6px_6px_0_#1B2559] transition-[translate,box-shadow] duration-150 hover:-translate-y-0.5 hover:shadow-[8px_8px_0_#1B2559] active:translate-y-1 active:shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-white sm:text-3xl"
        >
          직업 체험하러 가기
          <span aria-hidden className="text-xl sm:text-2xl">→</span>
        </Link>

        <p className="mt-6 text-sm font-semibold text-[#1B2559]/70">
          {done === 0 ? "한 직업에 10분쯤 걸려요" : `지금까지 ${done}개 직업을 체험했어요`}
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

      <style>{`
        @keyframes landing-float { from { margin-top: 0; } to { margin-top: -10px; } }
        .landing-sticker { animation: landing-float 2.6s ease-in-out infinite alternate; }
        @keyframes landing-sun { from { transform: scale(1); } to { transform: scale(1.04); } }
        .landing-sun { animation: landing-sun 4s ease-in-out infinite alternate; }
      `}</style>
    </main>
  );
}
