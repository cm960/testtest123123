import { useState } from "react";
import { Link } from "react-router";
import { jobs, type JobId } from "../games/jobs";
import { useJournals } from "../games/store";
import Notebook from "./Notebook";
import searchIcon from "./icons/search.svg";
import sortAscendingIcon from "./icons/sort-ascending.svg";
import sortDescendingIcon from "./icons/sort-descending.svg";

const GRADE_STYLE: Record<string, string> = {
  "전설의 프로": "bg-[#FFC93C] text-[#1B2559]",
  "믿음직한 베테랑": "bg-[#3A7BFF] text-white",
  "씩씩한 신입": "bg-[#9BD36A] text-[#1B2559]",
  견습생: "bg-[#1B2559]/10 text-[#1B2559]",
};

const koreanNames: Partial<Record<JobId, string>> = { ceo: "최고경영자" };
const koreanCollator = new Intl.Collator("ko-KR");
const sortedJobs = [...jobs].sort((a, b) => koreanCollator.compare(
  koreanNames[a.id] ?? a.name,
  koreanNames[b.id] ?? b.name,
));

function searchKey(name: string) {
  return name.normalize("NFC").toLowerCase().replace(/\s+/g, "");
}

export default function Home() {
  const all = useJournals();
  const [search, setSearch] = useState("");
  const [descending, setDescending] = useState(false);
  const query = searchKey(search);
  const visibleJobs = sortedJobs.filter(({ id, name }) =>
    searchKey(name).includes(query) || searchKey(koreanNames[id] ?? "").includes(query),
  );
  if (descending) visibleJobs.reverse();

  return (
    <main className="min-h-dvh bg-[#DCEBFF] text-[#1B2559]" style={{ wordBreak: "keep-all" }}>
      {/* 하늘: 위는 밝고 아래로 갈수록 바탕색으로 */}
      <div className="bg-[linear-gradient(180deg,#F3F8FF_0%,#DCEBFF_60%)]">
        <div className="mx-auto max-w-6xl px-5 pt-10 sm:pt-14">
          <header className="grid items-center gap-8 md:grid-cols-[1fr_auto]">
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

        </div>
      </div>

      <div className="mx-auto max-w-6xl px-5 pb-24 pt-12 sm:pt-16">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          <h2 className="font-display text-xl leading-tight tracking-[-0.01em] min-[380px]:text-2xl sm:text-4xl">어떤 일로 출근할까요?</h2>
          <div className="flex shrink-0 items-center gap-2 sm:gap-3">
            <label className="flex h-11 w-26 cursor-text items-center gap-1.5 rounded-full border-2 border-[#1B2559] bg-white px-2.5 shadow-[2px_2px_0_#1B2559] focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#3A7BFF] sm:w-48 sm:gap-2 sm:px-3">
              <img src={searchIcon} alt="" className="size-[18px] shrink-0" />
              <input
                type="search"
                aria-label="직업 검색"
                placeholder="검색"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                className="min-h-0! min-w-0 flex-1 self-stretch border-0! bg-transparent! text-base placeholder:text-[#626B7A] focus-visible:outline-none!"
              />
            </label>
            <button
              type="button"
              aria-label="직업 역순 정렬"
              aria-pressed={descending}
              onClick={() => setDescending((current) => !current)}
              className="grid size-11 cursor-pointer place-items-center rounded-full border-2 border-[#1B2559] bg-white shadow-[2px_2px_0_#1B2559] hover:bg-[#F3F8FF] active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3A7BFF]"
            >
              <img src={descending ? sortDescendingIcon : sortAscendingIcon} alt="" className="size-7" />
            </button>
          </div>
        </div>

        {visibleJobs.length === 0 && <p className="mt-6" role="status">검색 결과가 없어요.</p>}

        <ul className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleJobs.map((j) => {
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
