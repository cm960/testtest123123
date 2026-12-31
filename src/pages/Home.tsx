import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";
import Notebook from "./Notebook";

const DAY = [
  { t: "출근", e: "🌅", d: "오늘의 사정 확인" },
  { t: "오전", e: "☀️", d: "손으로 하는 일" },
  { t: "점심", e: "🍱", d: "몰려드는 순간" },
  { t: "오후", e: "⚡", d: "돌발 상황 카드" },
  { t: "퇴근", e: "🌙", d: "일지와 등급" },
];

const GRADE_STYLE: Record<string, string> = {
  "전설의 프로": "bg-[#FFC93C] text-[#1B2559]",
  "믿음직한 베테랑": "bg-[#3A7BFF] text-white",
  "씩씩한 신입": "bg-[#9BD36A] text-[#1B2559]",
  견습생: "bg-[#1B2559]/10 text-[#1B2559]",
};

export default function Home() {
  const all = useJournals();
  const done = jobs.filter((j) => all[j.id]).length;

  return (
    <main className="min-h-dvh bg-[#DCEBFF] text-[#1B2559]" style={{ wordBreak: "keep-all" }}>
      {/* 하늘: 위는 밝고 아래로 갈수록 바탕색으로 */}
      <div className="bg-[linear-gradient(180deg,#F3F8FF_0%,#DCEBFF_60%)]">
        <div className="mx-auto max-w-6xl px-5 pt-10 sm:pt-14">
          <header className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
            <div>
              <Link
                to="/"
                className="inline-flex items-center gap-2 rounded-full border-2 border-[#1B2559] bg-white px-3 py-1 text-sm font-bold shadow-[2px_2px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
              >
                <span aria-hidden>🪪</span>직업 체험 놀이터
              </Link>
              <h1 className="mt-5 font-display text-[clamp(2.7rem,7vw,5.4rem)] leading-[1.02] tracking-[-0.02em]">
                오늘 하루,
                <br />
                <span className="text-[#3A7BFF]">이 일</span>을 해볼까?
              </h1>
              <p className="mt-5 max-w-md text-lg leading-relaxed text-[#1B2559]/75">
                출근부터 퇴근까지 진짜 직업의 하루를 살아 봐요. 끝나면 퇴근 일지에 잘한 일과 힘들었던 일이 남아요.
              </p>
            </div>
            <Notebook />
          </header>

          {/* 하루의 흐름 띠 */}
          <section aria-label="하루 진행 순서" className="relative mt-10 sm:mt-14">
            <div className="overflow-hidden rounded-[28px] border-2 border-[#1B2559] shadow-[6px_6px_0_#1B2559]">
              <div className="bg-[linear-gradient(90deg,#FFD08A_0%,#FFE9B0_18%,#9CCBFF_42%,#6FA8FF_62%,#5D5BD6_84%,#1B2559_100%)] px-4 py-4 sm:px-6">
                <ol className="grid grid-cols-5 gap-1 sm:gap-3">
                  {DAY.map((s, i) => (
                    <li key={s.t} className="flex flex-col items-center text-center">
                      <span
                        aria-hidden
                        className="grid size-11 place-items-center rounded-full border-2 border-[#1B2559] bg-white text-xl shadow-[2px_2px_0_#1B2559] sm:size-14 sm:text-2xl"
                      >
                        {s.e}
                      </span>
                      <span className={`mt-2 font-display text-base sm:text-xl ${i >= 3 ? "text-white" : "text-[#1B2559]"}`}>{s.t}</span>
                      <span className={`hidden text-xs sm:block ${i >= 3 ? "text-white/80" : "text-[#1B2559]/70"}`}>{s.d}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[#1B2559] bg-white px-5 py-3 text-sm">
                <span className="font-semibold">직업 하나에 10분쯤 걸려요. 할 때마다 조금씩 달라져요.</span>
                <span className="rounded-full bg-[#1B2559]/5 px-3 py-1">
                  {done === 0 ? `${jobs.length}개 직업이 기다려요` : `${jobs.length}개 중 ${done}개 체험했어요`}
                </span>
              </div>
            </div>
          </section>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:pt-16">
        <div className="flex items-end justify-between gap-4">
          <h2 className="font-display text-3xl tracking-[-0.01em] sm:text-4xl">어떤 일로 출근할까요?</h2>
          <p className="hidden text-sm text-[#1B2559]/60 sm:block">카드를 누르면 바로 출근해요</p>
        </div>

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {jobs.map((j) => {
            const s = all[j.id];
            const grade = s?.best.grade;
            return (
              <li
                key={j.id}
                className="group relative flex flex-col overflow-hidden rounded-3xl border-2 border-[#1B2559] bg-white shadow-[5px_5px_0_#1B2559] transition-[translate,box-shadow] duration-150 hover:-translate-y-1 hover:shadow-[8px_8px_0_#1B2559] focus-within:-translate-y-1 focus-within:shadow-[8px_8px_0_#1B2559]"
              >
                <div className="relative h-28 border-b-2 border-[#1B2559]" style={{ background: j.color }}>
                  <span
                    aria-hidden
                    className="absolute left-5 top-5 grid size-20 place-items-center rounded-full border-2 border-[#1B2559] bg-white text-5xl shadow-[3px_3px_0_#1B2559] transition-transform duration-200 group-hover:rotate-[-6deg] group-hover:scale-105"
                  >
                    {j.emoji}
                  </span>
                  {grade && (
                    <span className={`absolute right-4 top-4 rounded-full border-2 border-[#1B2559] px-3 py-1 text-xs font-bold ${GRADE_STYLE[grade] ?? "bg-white"}`}>
                      {grade}
                    </span>
                  )}
                </div>
                <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
                  <h3 className="font-display text-2xl tracking-[-0.01em]">
                    <Link
                      to={`/play/${j.id}`}
                      className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none"
                      aria-label={`${j.name}로 출근하기`}
                    >
                      {j.name}
                    </Link>
                  </h3>
                  <p className="mt-0.5 text-sm text-[#1B2559]/55">{j.place}</p>
                  <p className="mt-2 line-clamp-2 text-[15px] leading-relaxed text-[#1B2559]/80">{j.pitch}</p>
                  <div className="mt-auto flex items-center justify-between pt-4 text-sm">
                    <span className="font-bold text-[#3A7BFF] transition-transform duration-150 group-hover:translate-x-1">
                      {s ? "다시 출근하기 →" : "첫 출근하기 →"}
                    </span>
                    {s && (
                      <Link
                        to={`/journal/${j.id}`}
                        className="relative z-10 rounded-full border-2 border-[#1B2559] bg-white px-3 py-1 font-semibold focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
                      >
                        퇴근 일지
                      </Link>
                    )}
                  </div>
                </div>
                <span aria-hidden className="pointer-events-none absolute inset-0 rounded-3xl outline-3 outline-offset-2 outline-[#3A7BFF] opacity-0 group-focus-within:opacity-100" />
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
