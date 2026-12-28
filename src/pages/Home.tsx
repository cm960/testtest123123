import { Link } from "react-router";
import { jobs } from "../games/jobs";
import { useJournals } from "../games/store";
import { ro } from "../games/types";

export default function Home() {
  const all = useJournals();
  const stamped = jobs.filter((j) => all[j.id]).length;

  return (
    <main className="min-h-dvh bg-[#DCEBFF] text-[#1B2559]" style={{ wordBreak: "keep-all" }}>
      <div className="mx-auto max-w-5xl px-5 pb-20 pt-10 sm:pt-16">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-[clamp(2.6rem,8vw,5rem)] leading-[1.05] tracking-[-0.02em]">
              오늘 하루,
              <br />
              <span className="text-[#3A7BFF]">이 일</span>을 해볼까?
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#1B2559]/80">
              출근부터 퇴근까지 진짜 직업의 하루를 살아 봐요. 어떤 일을 하는지, 무엇이 힘든지 직접 겪고 나면 퇴근 일지에 정리해 드려요.
            </p>
          </div>
          <div className="rounded-2xl border-2 border-[#1B2559] bg-white px-5 py-4 shadow-[4px_4px_0_#1B2559]">
            <p className="text-sm font-semibold">내 직업 수첩</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {jobs.map((j) => (
                <span
                  key={j.id}
                  title={j.name}
                  className={`grid size-9 place-items-center rounded-full border-2 text-lg ${
                    all[j.id] ? "border-[#1B2559]" : "border-dashed border-[#1B2559]/30 opacity-40 grayscale"
                  }`}
                  style={{ background: all[j.id] ? j.color : "transparent" }}
                >
                  {j.emoji}
                </span>
              ))}
            </div>
            <p className="mt-2 text-sm text-[#1B2559]/70">
              체험 완료 {stamped} / {jobs.length}
            </p>
          </div>
        </header>

        <ul className="mt-12 grid gap-5 sm:grid-cols-2">
          {jobs.map((j) => {
            const s = all[j.id];
            return (
              <li key={j.id} className="flex flex-col sm:last:odd:col-span-2 rounded-3xl border-2 border-[#1B2559] bg-white p-6 shadow-[6px_6px_0_#1B2559]">
                <div className="flex items-start justify-between gap-4">
                  <span
                    className="grid size-20 place-items-center rounded-full border-2 border-[#1B2559] text-5xl"
                    style={{ background: j.color }}
                    aria-hidden
                  >
                    {j.emoji}
                  </span>
                  <span className="rounded-full bg-[#1B2559]/5 px-3 py-1 text-sm">
                    {s ? `최고 등급: ${s.best.grade}` : "아직 체험 전이에요"}
                  </span>
                </div>
                <h2 className="mt-5 font-display text-3xl tracking-[-0.01em]">{j.name}</h2>
                <p className="mt-1 text-sm text-[#1B2559]/60">근무지: {j.place}</p>
                <p className="mt-2 leading-relaxed text-[#1B2559]/80">{j.pitch}</p>
                <div className="mt-auto flex flex-wrap gap-3 pt-5">
                  <Link
                    to={`/play/${j.id}`}
                    className="rounded-full border-2 border-[#1B2559] bg-[#3A7BFF] px-5 py-2.5 font-bold text-white shadow-[3px_3px_0_#1B2559] active:translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#1B2559]"
                  >
                    {ro(j.name)} 출근하기
                  </Link>
                  {s && (
                    <Link
                      to={`/journal/${j.id}`}
                      className="rounded-full border-2 border-[#1B2559] bg-white px-5 py-2.5 font-semibold shadow-[3px_3px_0_#1B2559] focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
                    >
                      퇴근 일지 보기
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </main>
  );
}
